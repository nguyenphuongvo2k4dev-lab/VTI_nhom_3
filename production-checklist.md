# KTX SmartDorm AI RAG - Production Deployment Checklist

## 1. Environment Configuration
- [ ] Configure `MONGODB_URI` for production database
- [ ] Configure `SESSION_SECRET` with a secure random value
- [ ] Configure `NODE_ENV=production`
- [ ] Configure the selected chat provider key (Gemini, OpenAI, or Anthropic) in the admin system configuration
- [ ] Configure a Gemini key for semantic document/query embeddings; this remains separate from the selected chat provider
- [ ] Configure a stable `AI_CONFIG_ENCRYPTION_KEY` of at least 32 characters to encrypt provider keys saved in admin settings
- [ ] Configure `EMBEDDING_MODEL` to an available Gemini embedding model (defaults to `gemini-embedding-001`)
- [ ] Configure `CHAT_MODEL` as the default Gemini model when no model is saved in admin settings
- [ ] Confirm the privacy policy permits sending retrieved document excerpts and minimal role-scoped business data to Google Gemini
- [ ] Configure `PORT` for the service
- [ ] Restrict CORS to trusted frontend domains only
- [ ] Set up production logging service and log retention policy

## 2. Vector Database Setup
- [ ] Decide between MongoDB Atlas Vector Search or external vector DB (Qdrant / pgvector)
- [ ] Create vector index for `ragChunks` collection if using Atlas
- [ ] Store `embedding`, `documentId`, `title`, `section`, `source`, `createdAt` in metadata
- [ ] Ensure live transactional data stays in MongoDB collections, not inside vector index
- [ ] Test vector retrieval with Vietnamese queries
- [ ] Test empty-result fallback behavior

## 3. Document Processing and Ingestion
- [ ] Validate allowed formats: `.txt`, `.pdf`, `.docx`
- [ ] Enforce max file size (recommended 8MB)
- [ ] Validate MIME type and extension consistency
- [ ] Sanitize uploaded document contents before indexing
- [ ] Extract raw text from PDF/DOCX/TXT successfully
- [ ] Split text into chunks with overlap strategy
- [ ] Generate embeddings for each chunk
- [ ] Store chunk metadata and source references
- [ ] Ensure failed document ingestion is visible in admin UI
- [ ] Add background job option for large files and high volume uploads

## 4. AI Safety and Guardrails
- [ ] Keep API keys on backend only
- [ ] Enforce rate limiting per user/role
- [ ] Block prompt injection patterns in user queries and uploaded documents
- [ ] Set provider timeout and retry policy
- [ ] Add fallback answer when AI fails
- [ ] Verify missing Gemini credentials use the deterministic RAG answer fallback
- [ ] Do not expose raw system prompts to frontend
- [ ] Log only minimal necessary metadata, not raw sensitive content

## 5. Authorization and Access Control
- [ ] Require valid session at backend for all AI endpoints
- [ ] Verify role from server-side session, not frontend payload
- [ ] Restrict student scope to personal data only
- [ ] Restrict manager scope to assigned/authorized domains only
- [ ] Restrict technician scope to assigned tickets and related data
- [ ] Allow admin to manage RAG documents and AI usage logs
- [ ] Ensure RAG is never used to bypass MongoDB authorization rules

## 6. Role-based Chat Behavior
- [ ] Student queries can answer personal and policy-related questions
- [ ] Manager queries can answer scope-appropriate operational data
- [ ] Technician queries can answer assigned work orders and process guidance
- [ ] Admin queries can answer system-wide monitoring and doc management questions
- [ ] Ensure chatbot does not execute state-changing actions like approval/payment/closure automatically

## 7. Monitoring and Observability
- [ ] Track user ID, role, conversation ID, and latency
- [ ] Track AI data source (`rag`, `mongodb`, `hybrid`)
- [ ] Track status (`success` / `error`)
- [ ] Track document ingestion status
- [ ] Track vector search result counts
- [ ] Set alerts for high error rate or rate-limit spikes
- [ ] Add admin dashboard for AI usage statistics

## 8. Performance and Scaling
- [ ] Limit retrieved chunks (`topK`) to a safe value
- [ ] Optimize chunk size for policy documents
- [ ] Cache repeated embeddings if documents are unchanged
- [ ] Use async/background processing for large files
- [ ] Use database indexes for chat history and RAG metadata
- [ ] Test under concurrent user traffic

## 9. Backup and Recovery
- [ ] Back up `ragDocuments`, `ragChunks`, and chatbot history
- [ ] Back up AI usage logs
- [ ] Document restore procedure for knowledge base
- [ ] Document rollback procedure if AI indexing fails

## 10. Final Production Sign-off
- [ ] AI credentials are configured and valid
- [ ] Vector database is reachable and indexed
- [ ] Chat API endpoints return expected responses
- [ ] Role-based authorization is validated
- [ ] Upload and indexing works for PDF/DOCX/TXT
- [ ] UI source labels are user-friendly and accurate
- [ ] RAG answers are clearly separated from live business data answers
- [ ] Build and lint pass in production config
- [ ] Alerts and logs are active
- [ ] Vietnamese queries with/without accents are tested
- [ ] All required docs and operational runbooks are available
