import { toUserView } from "./adapters";
import { getSession } from "./sessionStore";

export const ACCOUNT_EVENT = "miniSocialAccountUpdated";

export function currentUser() {
  return toUserView(getSession()?.user);
}

export function isAdmin(account = currentUser()) {
  return account?.role === "ADMIN";
}

export function isUser(account = currentUser()) {
  return account?.role === "USER";
}
