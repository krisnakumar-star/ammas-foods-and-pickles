
import { createHash } from "node:crypto";
import mongoose from "mongoose";

import RefreshToken from "../models/RefreshToken.js";
import {
  generateAccessToken,
  generateRefreshToken,
  TokenPayload,
} from "./token.js";

const REFRESH_TOKEN_DAYS = 7;

export const hashRefreshToken = (token: string): string => {
  return createHash("sha256").update(token).digest("hex");
};

export const createSession = async (payload: TokenPayload) => {
  const accessToken = generateAccessToken(payload);
  const refreshToken = generateRefreshToken(payload);

  const expiresAt = new Date(
    Date.now() + REFRESH_TOKEN_DAYS * 24 * 60 * 60 * 1000
  );

  await RefreshToken.create({
    userId: new mongoose.Types.ObjectId(payload.userId),
    tokenHash: hashRefreshToken(refreshToken),
    expiresAt,
  });

  return { accessToken, refreshToken };
};

export const rotateSession = async (
  oldToken: string,
  payload: TokenPayload
) => {
  const oldTokenHash = hashRefreshToken(oldToken);

  // Atomically consume the old refresh token.
  const existingSession = await RefreshToken.findOneAndDelete({
    tokenHash: oldTokenHash,
    userId: payload.userId,
    expiresAt: { $gt: new Date() },
  });

  if (!existingSession) {
    return null;
  }

  // Issue and persist a new session.
  return createSession(payload);
};

export const revokeSession = async (token: string): Promise<void> => {
  await RefreshToken.deleteOne({
    tokenHash: hashRefreshToken(token),
  });
};
