
import jwt from "jsonwebtoken";

export interface TokenPayload {
  userId: string;
  role: "admin" | "customer";
}

const getAccessSecret = (): string => {
  const secret = process.env.ACCESS_TOKEN_SECRET;

  if (!secret) {
    throw new Error("ACCESS_TOKEN_SECRET is missing");
  }

  return secret;
};

const getRefreshSecret = (): string => {
  const secret = process.env.REFRESH_TOKEN_SECRET;

  if (!secret) {
    throw new Error("REFRESH_TOKEN_SECRET is missing");
  }

  return secret;
};

export const generateAccessToken = (
  payload: TokenPayload
): string => {
  return jwt.sign(payload, getAccessSecret(), {
    expiresIn: "15m",
  });
};

export const generateRefreshToken = (
  payload: TokenPayload
): string => {
  return jwt.sign(payload, getRefreshSecret(), {
    expiresIn: "7d",
  });
};

export const verifyAccessToken = (
  token: string
): TokenPayload => {
  return jwt.verify(token, getAccessSecret()) as TokenPayload;
};

export const verifyRefreshToken = (
  token: string
): TokenPayload => {
  return jwt.verify(token, getRefreshSecret()) as TokenPayload;
};
