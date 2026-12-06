/** Estado retornado pelas server actions usadas com useActionState. */
export type ActionState = {
  status: "idle" | "success" | "error";
  message?: string;
};

export const IDLE_STATE: ActionState = { status: "idle" };

export function fail(message: string): ActionState {
  return { status: "error", message };
}

export function succeed(message?: string): ActionState {
  return { status: "success", message };
}
