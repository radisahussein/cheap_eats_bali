/** The shape every server action returns; `fields` names the form fields a validation error points at. */
export type ActionResult<T> =
  | { success: true; data: T }
  | { success: false; error: string; fields?: string[] };
