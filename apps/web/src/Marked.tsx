/** Text in which the names of buttons, between two stars, stand out. They can be in another language. */
export function Marked({ children }: { children: string }) {
  return children.split('**').map((part, index) =>
    index % 2 ? (
      <strong key={index}>
        <bdi>{part}</bdi>
      </strong>
    ) : (
      part
    ),
  );
}
