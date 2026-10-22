export interface Paginacion {
  page: number;
  pageSize: number;
}

export interface Paginado<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export function paginar<T>(items: T[], total: number, { page, pageSize }: Paginacion): Paginado<T> {
  return { items, total, page, pageSize, totalPages: Math.max(1, Math.ceil(total / pageSize)) };
}
