import type { TokenPair } from '@interfaces/jwt.interface';

import { UserResponseDTO } from './user.dto';

export interface LoginRequestDTO {
  email: string;
  password: string;
}

export class LoginResponseDTO {
  user: UserResponseDTO;
  tokens: TokenPairDTO;

  constructor(user: UserResponseDTO, tokens: TokenPairDTO) {
    this.user = user;
    this.tokens = tokens;
  }
}

/** API token pair (snake_case JSON). */
export interface TokenPairDTO {
  access_token: string;
  refresh_token: string;
  expires_at: number;
}

export function toTokenPairDTO(tokens: TokenPair): TokenPairDTO {
  return {
    access_token: tokens.accessToken,
    refresh_token: tokens.refreshToken,
    expires_at: tokens.expiresAt,
  };
}

export interface RefreshTokenRequestDTO {
  refresh_token: string;
}

export class RefreshTokenResponseDTO {
  tokens: TokenPairDTO;

  constructor(tokens: TokenPairDTO) {
    this.tokens = tokens;
  }
}

export interface RegisterRequestDTO {
  name: string;
  email: string;
  password: string;
  mobile?: string;
}

export interface ChangePasswordRequestDTO {
  current_password: string;
  new_password: string;
  confirm_password: string;
}

export interface ResetPasswordRequestDTO {
  token: string;
  new_password: string;
  confirm_password: string;
}

export interface ForgotPasswordRequestDTO {
  email: string;
}