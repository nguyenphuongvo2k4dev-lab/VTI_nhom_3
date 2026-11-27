import type { Db } from 'mongodb';

export interface SessionIdentity {
  id: string;
  role: 'student' | 'manager' | 'technician' | 'admin';
}

export class MongoBusinessService {
  constructor(private readonly db: Db) {}

  async getRoomAvailability() {
    const [rooms, occupancy] = await Promise.all([
      this.db.collection('rooms')
        .find({}, { projection: { _id: 0, building: 1, roomNumber: 1, capacity: 1, status: 1 } })
        .toArray(),
      this.db.collection('studentProfiles')
        .aggregate<{
          _id: { building: string; roomNumber: string };
          count: number;
        }>([
          {
            $match: {
              building: { $type: 'string', $ne: '' },
              roomNumber: { $type: 'string', $ne: '' }
            }
          },
          {
            $group: {
              _id: { building: '$building', roomNumber: '$roomNumber' },
              count: { $sum: 1 }
            }
          }
        ])
        .toArray()
    ]);

    const occupiedByRoom = new Map(
      occupancy.map(({ _id, count }) => [
        JSON.stringify([_id.building, _id.roomNumber]),
        count
      ])
    );
    const availableRooms = rooms.reduce((count, room) => {
      if (room.status === 'maintenance') return count;
      const occupied = occupiedByRoom.get(JSON.stringify([room.building, room.roomNumber])) ?? 0;
      return count + (occupied < Number(room.capacity || 0) ? 1 : 0);
    }, 0);
    const availableBeds = rooms.reduce((count, room) => {
      if (room.status === 'maintenance') return count;
      const occupied = occupiedByRoom.get(JSON.stringify([room.building, room.roomNumber])) ?? 0;
      return count + Math.max(0, Number(room.capacity || 0) - occupied);
    }, 0);

    return {
      totalRooms: rooms.length,
      availableRooms,
      availableBeds,
      updatedAt: new Date().toISOString()
    };
  }

  async getStudentProfile(user: SessionIdentity) {
    if (user.role !== 'student') return null;
    const profiles = this.db.collection('studentProfiles');
    return profiles.findOne({ studentId: user.id }, { projection: { _id: 0 } });
  }

  async getLatestStudentBill(user: SessionIdentity) {
    if (user.role !== 'student') return null;
    const bills = this.db.collection('studentBills');
    return bills.findOne(
      { studentId: user.id },
      { sort: { dueDate: -1 }, projection: { _id: 0 } }
    );
  }

  async getLatestRoomRequest(user: SessionIdentity) {
    if (user.role !== 'student') return null;
    const roomRequests = this.db.collection('roomRequests');
    return roomRequests.findOne(
      { studentId: user.id },
      { sort: { createdAt: -1 }, projection: { _id: 0 } }
    );
  }

  async getAssignedTickets(user: SessionIdentity) {
    if (user.role === 'student') {
      return this.db.collection('studentTickets').find({ studentId: user.id }, { projection: { _id: 0 } }).toArray();
    }
    if (user.role === 'technician') {
      return this.db.collection('studentTickets').find({ assignedTo: user.id }, { projection: { _id: 0 } }).toArray();
    }
    if (user.role === 'manager') {
      return this.db.collection('studentTickets').find({ status: { $ne: 'completed' } }, { projection: { _id: 0 } }).toArray();
    }
    return this.db.collection('studentTickets').find({}, { projection: { _id: 0 } }).toArray();
  }

  async getRoomInfo(user: SessionIdentity) {
    if (user.role !== 'student') return null;
    const profile = await this.getStudentProfile(user);
    if (!profile) return null;
    const rooms = this.db.collection('rooms');
    return rooms.findOne({ roomNumber: String(profile.roomNumber || '') }, { projection: { _id: 0 } });
  }

  async getRoleScopedSummary(user: SessionIdentity) {
    if (user.role === 'student') {
      return {
        scope: 'personal',
        profile: await this.getStudentProfile(user),
        latestBill: await this.getLatestStudentBill(user),
        latestRequest: await this.getLatestRoomRequest(user),
        roomInfo: await this.getRoomInfo(user)
      };
    }

    if (user.role === 'manager') {
      const [pendingRequests, rooms, activeTickets] = await Promise.all([
        this.db.collection('roomRequests').countDocuments({ status: 'pending' }),
        this.db.collection('rooms').countDocuments(),
        this.db.collection('studentTickets').countDocuments({ status: { $ne: 'completed' } })
      ]);
      return {
        scope: 'manager',
        pendingRequests,
        roomCount: rooms,
        activeTickets,
        latestRoomRequests: await this.db.collection('roomRequests')
          .find({}, { projection: { _id: 0 } })
          .sort({ createdAt: -1 })
          .limit(3)
          .toArray()
      };
    }

    if (user.role === 'technician') {
      const assignedTickets = await this.getAssignedTickets(user);
      const openCount = assignedTickets.filter((ticket) => ticket.status !== 'completed').length;
      return {
        scope: 'technician',
        assignedCount: assignedTickets.length,
        openCount,
        tickets: assignedTickets.slice(0, 5)
      };
    }

    const [studentCount, pendingRequests, activeTickets] = await Promise.all([
      this.db.collection('studentProfiles').countDocuments(),
      this.db.collection('roomRequests').countDocuments({ status: 'pending' }),
      this.db.collection('studentTickets').countDocuments({ status: { $ne: 'completed' } })
    ]);

    return {
      scope: 'admin',
      studentCount,
      pendingRequests,
      activeTickets,
      latestSystemActivity: await this.db.collection('auditLogs')
        .find({}, { projection: { _id: 0 } })
        .sort({ time: -1 })
        .limit(3)
        .toArray()
    };
  }

  async getContextForQuestion(user: SessionIdentity, question: string): Promise<Record<string, unknown>> {
    const profile = await this.getStudentProfile(user);
    const latestBill = await this.getLatestStudentBill(user);
    const latestRequest = await this.getLatestRoomRequest(user);
    const tickets = await this.getAssignedTickets(user);
    const roomInfo = await this.getRoomInfo(user);
    const roleSummary = await this.getRoleScopedSummary(user);

    return {
      user,
      profile,
      latestBill,
      latestRequest,
      tickets: tickets.slice(0, 5),
      roomInfo,
      roleSummary,
      question
    };
  }
}
