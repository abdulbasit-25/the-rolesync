export function createAuthLifecycle() {
  let generation = 0;
  let inFlight = false;
  let status = "loading";
  let user = null;
  let error = "";

  return {
    beginSessionCheck() {
      if (inFlight) return null;
      inFlight = true;
      status = "loading";
      error = "";
      return { generation };
    },
    completeSessionCheck(checkGeneration, nextUser, caught) {
      if (checkGeneration !== generation) return false;
      inFlight = false;
      if (caught) {
        status = "unauthenticated";
        user = null;
        error =
          caught.status === 401
            ? ""
            : caught.message || "Unable to verify your session.";
      } else {
        status = "authenticated";
        user = nextUser;
        error = "";
      }
      return true;
    },
    loginSuccess(nextUser) {
      generation += 1;
      inFlight = false;
      status = "authenticated";
      user = nextUser;
      error = "";
    },
    logout() {
      generation += 1;
      inFlight = false;
      status = "unauthenticated";
      user = null;
      error = "";
    },
    getState() {
      return { status, user, error };
    },
  };
}
