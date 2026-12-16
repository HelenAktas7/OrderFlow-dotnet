export type PagedResult<T> = {
  items: T[];
  totalCount: number;
  page: number;
  pageSize: number;
};

export type ProblemDetails = {
  status?: number;
  title?: string;
  detail?: string;
  errors?: Record<string, string[]>;
};
