import { addBoard, addImages, removeBoard, removeImage, renameBoard, splitColumns } from "./inspiration";

const boards = [{ id: "a", title: "A", images: ["1", "2", "1"] }];

describe("дошки натхнення", () => {
  it("додає, перейменовує й видаляє дошку", () => {
    expect(addBoard("b", "B")(boards)).toHaveLength(2);
    expect(renameBoard("a", "C")(boards)[0].title).toBe("C");
    expect(removeBoard("a")(boards)).toEqual([]);
  });

  it("додає й прибирає фото", () => {
    expect(addImages("a", ["3"])(boards)[0].images).toEqual(["1", "2", "1", "3"]);
    expect(removeImage("a", 2, "1")(boards)[0].images).toEqual(["1", "2"]);
    // партнер уже змінив список: шукаємо за адресою
    expect(removeImage("a", 0, "2")(boards)[0].images).toEqual(["1", "1"]);
    expect(removeImage("a", 0, "9")(boards)[0]).toBe(boards[0]);
  });

  it("ділить фото на дві колонки по порядку", () => {
    expect(splitColumns([1, 1, 1, 1])).toEqual([[0, 1], [2, 3]]);
    expect(splitColumns([1, 1, 1])).toEqual([[0, 1], [2]]);
    expect(splitColumns([])).toEqual([[], []]);
  });
});
