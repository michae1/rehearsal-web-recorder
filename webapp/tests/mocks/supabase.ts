export const supabaseStorageMock = {
  from: () => ({
    upload: async () => ({
      data: { path: "recordings/mock.wav" },
      error: null,
    }),
    createSignedUrl: async () => ({
      data: { signedUrl: "https://storage.example.com/mock.wav" },
      error: null,
    }),
    remove: async () => ({ data: null, error: null }),
  }),
};

export const supabaseClientMock = {
  storage: supabaseStorageMock,
  auth: {
    getSession: async () => ({
      data: { session: { user: { id: "user-123" } } },
      error: null,
    }),
    getUser: async () => ({ data: { user: { id: "user-123" } }, error: null }),
  },
};
