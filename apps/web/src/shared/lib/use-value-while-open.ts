import { useState } from "react";

export const useValueWhileOpen = <T>(value: T, open: boolean): T => {
  const [held, setHeld] = useState(value);

  if (open && !Object.is(held, value)) {
    setHeld(value);
  }

  return open ? value : held;
};
