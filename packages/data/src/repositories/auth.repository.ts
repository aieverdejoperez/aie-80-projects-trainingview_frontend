import type {
  AuthCurrentUser,
  AuthLoginRequest,
  AuthLoginResponse,
  AuthMagicLinkRequest,
  AuthRecoveryRequest,
  AuthRegisterRequest,
} from '@tv/types/auth';

export interface AuthRepository {
  login(input: AuthLoginRequest): Promise<AuthLoginResponse>;
  logout(): Promise<void>;
  register(input: AuthRegisterRequest): Promise<void>;
  getCurrentUser(): Promise<AuthCurrentUser>;
  sendMagicLink(input: AuthMagicLinkRequest): Promise<void>;
  sendRecoveryEmail(input: AuthRecoveryRequest): Promise<void>;
  verifyTwoFa(challengeToken: string, code: string): Promise<AuthLoginResponse>;
}
