// Ключі сторінки «Бюджет». Огляд тримає під ["budget"] відповідь, у якій помилка стає null,
// тому сторінка має власний ключ; мутації оновлюють обидва.
export const budgetKeys = {
  page: ["budget", "page"] as const,
  vendors: ["vendors", "pipeline", "manual"] as const,
};
