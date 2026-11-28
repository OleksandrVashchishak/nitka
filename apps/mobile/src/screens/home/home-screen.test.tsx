import { render, screen } from "@testing-library/react-native";

import { HomeScreen } from "./home-screen";

test("показує назву продукту", async () => {
  await render(<HomeScreen />);
  expect(screen.getByTestId("home-title")).toHaveTextContent("fata.studio");
});
