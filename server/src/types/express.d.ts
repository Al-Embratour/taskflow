// Tells TypeScript that the `authenticate` middleware adds `userId` to the request.
declare global {
  namespace Express {
    interface Request {
      userId?: string;
    }
  }
}

export {};
