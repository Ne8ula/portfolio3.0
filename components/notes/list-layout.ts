export function listLayout(count: number) {
  const firstRowOnly = count > 6 && count <= 9
  const columns = count <= 6 ? Math.max(count, 1) : firstRowOnly ? 6 : Math.ceil(count / 2)
  return { columns, firstRowOnly }
}
