const MARKER = /^\[Song dedication\]\nRecipient: ([^\n]*)\nRelationship: ([^\n]*)\n\[End dedication\]\n\n/;
export function readDedication(context: string) {
  const match = MARKER.exec(context);
  return { name: match?.[1] ?? '', relationship: match?.[2] ?? '', story: match ? context.slice(match[0].length) : context };
}
export function writeDedication(story: string, name: string, relationship: string) {
  const clean = (value: string) => value.replace(/[\r\n]/g, ' ').trim().slice(0, 80);
  const recipient = clean(name);
  return recipient ? `[Song dedication]\nRecipient: ${recipient}\nRelationship: ${clean(relationship)}\n[End dedication]\n\n${story}` : story;
}
