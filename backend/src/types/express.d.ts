import type { UserDocument } from '../modules/users/user.model';

declare global {
  namespace Express {
    interface Request {
      user?: UserDocument;
      validatedQuery?: any;
    }
  }
}

export {};
