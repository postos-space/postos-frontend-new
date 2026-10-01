import { get, post, setCsrfToken } from "../client"
import type { LoginInput, Session, SignupInput } from "../types"

/** Every call that returns a session also rotates the CSRF token. */
function remember(session: Session) {
  setCsrfToken(session.csrfToken)
  return session
}

export const authApi = {
  signup: (input: SignupInput) => post<Session>("/auth/signup", input).then(remember),
  login: (input: LoginInput) => post<Session>("/auth/login", input).then(remember),
  me: () => get<Session>("/auth/me").then(remember),
  logout: () =>
    post<void>("/auth/logout").finally(() => {
      setCsrfToken(null)
    }),
}
