
import { describe, it, expect } from "vitest";
import Ajv from "ajv";
import addFormats from "ajv-formats";

import {
  isValidValue,
  formatString,
  formatInteger,
  createSlug,
  formatImagePath,
  createFullImageUrl,
  convertRowToProduct,
  groupProductsByProperty,
  createPropertyStatistics,
  checkDuplicateIds,
  checkCollectionSlugs,
  loadJsonSchema
} from "../build.mjs";

const sampleRow = {
  id: "1",
  range: "Erasable Pen",
  reference: "EP0001",
  number: "001",
  name: "Panda",
  quote: "Hug Me",
  ink_color: "Black",
  collection: "The Real Ones",
  release_year: "2018",
  edition: "Standard",
  set: "Standalone",
  notes: "",
  image: "/assets/images/legami/001.webp"
};

describe("isValidValue", () => {
  it("accepts valid values", () => {
    expect(isValidValue("Panda")).toBe(true);
    expect(isValidValue(0)).toBe(true);
  });

  it("rejects empty values", () => {
    expect(isValidValue("")).toBe(false);
    expect(isValidValue(" ")).toBe(false);
    expect(isValidValue(null)).toBe(false);
    expect(isValidValue(undefined)).toBe(false);
  });
});

describe("formatString", () => {
  it("preserves leading zeros", () => {
    expect(formatString("001")).toBe("001");
  });

  it("preserves special characters", () => {
    expect(formatString("001★")).toBe("001★");
    expect(formatString("095-A")).toBe("095-A");
    expect(formatString("LE")).toBe("LE");
  });

  it("removes surrounding whitespace", () => {
    expect(formatString(" Panda ")).toBe("Panda");
  });

  it("returns an empty string for missing values", () => {
    expect(formatString(null)).toBe("");
    expect(formatString(undefined)).toBe("");
  });
});

describe("formatInteger", () => {
  it("converts strings to integers", () => {
    expect(formatInteger("1")).toBe(1);
    expect(formatInteger("2026")).toBe(2026);
  });

  it("returns null for missing values", () => {
    expect(formatInteger("")).toBe(null);
  });

  it("rejects invalid integers", () => {
    expect(() => formatInteger("abc")).toThrow();
    expect(() => formatInteger("1.5")).toThrow();
    expect(() => formatInteger("1e3")).toThrow();
  });
});

describe("createSlug", () => {
  it("creates URL-friendly collection names", () => {
    expect(createSlug("The Real Ones")).toBe("the-real-ones");
    expect(createSlug("Harry Potter")).toBe("harry-potter");
  });

  it("removes accents and special characters", () => {
    expect(createSlug("Édition spéciale")).toBe(
      "edition-speciale"
    );
  });
});

describe("formatImagePath", () => {
  it("removes the leading slash", () => {
    expect(
      formatImagePath("/assets/images/legami/001.webp")
    ).toBe("assets/images/legami/001.webp");
  });

  it("accepts empty image paths", () => {
    expect(formatImagePath("")).toBe("");
  });

  it("rejects invalid image paths", () => {
    expect(() => formatImagePath("../image.webp")).toThrow();
  });
});

describe("createFullImageUrl", () => {
  it("creates an absolute image URL", () => {
    expect(
      createFullImageUrl(
        "https://example.com/",
        "/assets/images/legami/001.webp"
      )
    ).toBe(
      "https://example.com/assets/images/legami/001.webp"
    );
  });

  it("handles base URLs without a trailing slash", () => {
    expect(
      createFullImageUrl(
        "https://example.com",
        "assets/images/legami/001.webp"
      )
    ).toBe(
      "https://example.com/assets/images/legami/001.webp"
    );
  });

  it("preserves empty image values", () => {
    expect(
      createFullImageUrl("https://example.com/", "")
    ).toBe("");
  });
});

describe("convertRowToProduct", () => {
  it("converts a CSV row to a product", () => {
    const product = convertRowToProduct(sampleRow);

    expect(product.id).toBe(1);
    expect(product.number).toBe("001");
    expect(product.name).toBe("Panda");
    expect(product.release_year).toBe(2018);
    expect(product.notes).toBe("");
  });

  it("preserves variant numbers", () => {
    const product = convertRowToProduct({
      ...sampleRow,
      number: "001★-A"
    });

    expect(product.number).toBe("001★-A");
  });

  it("handles incomplete products", () => {
    const product = convertRowToProduct({
      ...sampleRow,
      reference: "",
      name: "",
      release_year: "",
      image: ""
    });

    expect(product.reference).toBe("");
    expect(product.name).toBe("");
    expect(product.release_year).toBe(null);
    expect(product.image).toBe("");
  });
});

describe("groupProductsByProperty", () => {
  it("groups products by collection", () => {
    const products = [
      { id: 1, collection: "The Real Ones" },
      { id: 2, collection: "The Real Ones" },
      { id: 3, collection: "Harry Potter" }
    ];

    const groups = groupProductsByProperty(
      products,
      "collection"
    );

    expect(groups.size).toBe(2);
    expect(groups.get("The Real Ones")).toHaveLength(2);
    expect(groups.get("Harry Potter")).toHaveLength(1);
  });
});

describe("createPropertyStatistics", () => {
  it("counts products by property", () => {
    const products = [
      { edition: "Standard" },
      { edition: "Standard" },
      { edition: "Limited Edition" }
    ];

    const statistics = createPropertyStatistics(
      products,
      "edition"
    );

    expect(statistics["Standard"]).toBe(2);
    expect(statistics["Limited Edition"]).toBe(1);
  });
});

describe("checkDuplicateIds", () => {
  it("accepts unique IDs", () => {
    expect(() => {
      checkDuplicateIds([
        { id: 1 },
        { id: 2 }
      ]);
    }).not.toThrow();
  });

  it("rejects duplicate IDs", () => {
    expect(() => {
      checkDuplicateIds([
        { id: 1 },
        { id: 1 }
      ]);
    }).toThrow("Duplicate product ID: 1");
  });
});

describe("checkCollectionSlugs", () => {
  it("rejects duplicate collection slugs", () => {
    const collections = new Map([
      ["Harry Potter", []],
      ["Harry-Potter", []]
    ]);

    expect(() => {
      checkCollectionSlugs(collections);
    }).toThrow();
  });
});

describe("JSON schema validation", () => {
  async function createValidator() {
    const schema = await loadJsonSchema();

    const ajv = new Ajv({
      allErrors: true
    });

    addFormats(ajv);

    return ajv.compile(schema);
  }

  it("accepts a complete product", async () => {
    const validate = await createValidator();
    const product = convertRowToProduct(sampleRow);

    expect(validate(product)).toBe(true);
  });

  it("accepts an incomplete product", async () => {
    const validate = await createValidator();

    const product = convertRowToProduct({
      ...sampleRow,
      reference: "",
      name: "",
      release_year: "",
      edition: "",
      image: ""
    });

    expect(validate(product)).toBe(true);
  });

  it("rejects a numeric product number", async () => {
    const validate = await createValidator();
    const product = convertRowToProduct(sampleRow);

    product.number = 1;

    expect(validate(product)).toBe(false);
  });

  it("rejects unexpected properties", async () => {
    const validate = await createValidator();
    const product = convertRowToProduct(sampleRow);

    product.unknown = true;

    expect(validate(product)).toBe(false);
  });
});
