const isPlaceholderApiKey = (value: string): boolean =>
  /^(?:MY_.*_API_KEY|YOUR_.*|REPLACE(?:_|-).*)$/i.test(value);

export const getGoogleAiApiKey = (): string | undefined =>
  [process.env.GEMINI_API_KEY, process.env.GOOGLE_API_KEY]
    .map((value) => value?.trim())
    .find((value): value is string =>
      value !== undefined && value.length > 0 && !isPlaceholderApiKey(value)
    );
