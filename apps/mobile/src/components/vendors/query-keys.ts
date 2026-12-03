// Ключ сторінки «Підрядники». Префікс спільний з Оглядом (["vendors","pipeline"]) і
// списком у Бюджеті, тож інвалідація за префіксом оновлює всіх.
export const vendorKeys = {
  all: ["vendors", "pipeline"] as const,
  page: ["vendors", "pipeline", "page"] as const,
};
