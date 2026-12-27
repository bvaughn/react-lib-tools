import { screen } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import { renderWithProviders } from "../../../test-utils";
import GettingStartedRoute from "./GettingStartedRoute";

describe("GettingStartedRoute", () => {
  function getInstallCommand(packageName: string) {
    const { container } = renderWithProviders(<GettingStartedRoute />, {
      context: { packageName }
    });

    expect(screen.queryByText(/PACKAGE_NAME/)).toBeNull();

    return container.querySelector("code");
  }

  test("should show the command to install the package", () => {
    const code = getInstallCommand("sample-lib");

    expect(code?.textContent).toBe("npm install sample-lib");
    expect(code?.querySelector(".tok-keyword")?.textContent).toBe("npm");
  });

  test("should escape the package name", () => {
    const packageName = `<img src="x"> & $& $'`;
    const code = getInstallCommand(packageName);

    expect(code?.textContent).toBe(`npm install ${packageName}`);
    expect(code?.querySelector("img")).toBeNull();
  });
});
