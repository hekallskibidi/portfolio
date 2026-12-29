/** Button text that rolls up under the mouse. The second copy is a text shadow (.roll in globals.css), so screen readers get the words once. */
export const Roll = ({ children }: { children: string }) => <span className="roll"><span>{children}</span></span>;
