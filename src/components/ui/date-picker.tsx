import { Input, type InputProps } from "./input";

/** Native date entry preserves keyboard/mobile support; availability is not inferred. */
export function DatePicker(props: Omit<InputProps, "type">) {
  return <Input {...props} type="date" />;
}
