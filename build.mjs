
import Ajv from "ajv";
import addFormats from "ajv-formats";
import { parse } from "csv-parse/sync";
import fs from "fs-extra";
import path from "node:path";
import { pathToFileURL } from "node:url";

const BASE_URL = "https://fchavonet.github.io/full_stack-my_legami-api/";
const CSV_FILE = "./data/legami.csv";
const SCHEMA_FILE = "./schema/legami.schema.json";
const OUTPUT_DIRECTORY = "./api/v1/";
const API_VERSION = "1.0.0";

const CSV_COLUMNS = [
  "id",
  "range",
  "reference",
  "number",
  "name",
  "quote",
  "ink_color",
  "collection",
  "release_year",
  "edition",
  "set",
  "notes",
  "image"
];

/********************
* UTILITY FUNCTIONS *
********************/

// Check if value is valid and not empty.
export function isValidValue(value) {
  if (value === undefined || value === null) {
    return false;
  }

  if (String(value).trim().length === 0) {
    return false;
  }

  return true;
}

// Convert a value to a clean string.
export function formatString(value) {
  if (!isValidValue(value)) {
    return "";
  }

  return String(value).trim();
}

// Convert a value to an integer.
export function formatInteger(value) {
  if (!isValidValue(value)) {
    return null;
  }

  const cleanValue = String(value).trim();

  if (!/^\d+$/.test(cleanValue)) {
    throw new Error("Invalid integer: " + cleanValue);
  }

  const integerValue = Number(cleanValue);

  if (!Number.isSafeInteger(integerValue)) {
    throw new Error("Invalid integer: " + cleanValue);
  }

  return integerValue;
}

// Convert a string to a URL-friendly slug.
export function createSlug(value) {
  return formatString(value)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

// Create a relative image path.
export function formatImagePath(imagePath) {
  const cleanPath = formatString(imagePath)
    .replace(/\\/g, "/")
    .replace(/^\/+/, "");

  if (cleanPath === "") {
    return "";
  }

  if (
    !cleanPath.startsWith("assets/images/") ||
    cleanPath.split("/").includes("..")
  ) {
    throw new Error("Invalid image path: " + cleanPath);
  }

  return cleanPath;
}

// Create a full image URL.
export function createFullImageUrl(baseUrl, imagePath) {
  const cleanPath = formatImagePath(imagePath);

  if (cleanPath === "") {
    return "";
  }

  if (baseUrl.endsWith("/")) {
    return baseUrl + cleanPath;
  }

  return baseUrl + "/" + cleanPath;
}

/*************************
* API CREATION FUNCTIONS *
*************************/

// Read the CSV file and return data.
export async function readCsvFile(filePath) {
  const fileContent = await fs.readFile(filePath, "utf8");

  const csvRows = parse(fileContent, {
    bom: true,
    columns: (headers) => {
      if (
        JSON.stringify(headers) !==
        JSON.stringify(CSV_COLUMNS)
      ) {
        throw new Error("Invalid CSV headers.");
      }

      return headers;
    },
    trim: true,
    skip_empty_lines: true
  });

  return csvRows;
}

// Load the JSON schema.
export async function loadJsonSchema() {
  const schemaContent = await fs.readFile(
    SCHEMA_FILE,
    "utf8"
  );

  return JSON.parse(schemaContent);
}

// Convert a CSV row to a product object.
export function convertRowToProduct(csvRow) {
  const productObject = {
    id: formatInteger(csvRow.id),
    range: formatString(csvRow.range),
    reference: formatString(csvRow.reference),
    number: formatString(csvRow.number),
    name: formatString(csvRow.name),
    quote: formatString(csvRow.quote),
    ink_color: formatString(csvRow.ink_color),
    collection: formatString(csvRow.collection),
    release_year: formatInteger(csvRow.release_year),
    edition: formatString(csvRow.edition),
    set: formatString(csvRow.set),
    notes: formatString(csvRow.notes),
    image: createFullImageUrl(BASE_URL, csvRow.image)
  };

  return productObject;
}

// Check if a product image exists.
export async function checkProductImage(imagePath) {
  const cleanPath = formatImagePath(imagePath);

  if (cleanPath === "") {
    return false;
  }

  return fs.pathExists(cleanPath);
}

// Group products by a given property.
export function groupProductsByProperty(allProducts, property) {
  const groupedProducts = new Map();

  for (const currentProduct of allProducts) {
    const propertyValue = currentProduct[property];

    if (!isValidValue(propertyValue)) {
      continue;
    }

    const propertyKey = String(propertyValue);

    if (!groupedProducts.has(propertyKey)) {
      groupedProducts.set(propertyKey, []);
    }

    groupedProducts.get(propertyKey).push(currentProduct);
  }

  return groupedProducts;
}

// Create statistics for a given property.
export function createPropertyStatistics(allProducts, property) {
  const groupedProducts = groupProductsByProperty(
    allProducts,
    property
  );

  const statistics = Object.create(null);

  for (const [propertyKey, products] of groupedProducts) {
    statistics[propertyKey] = products.length;
  }

  return statistics;
}

// Check for duplicate product IDs.
export function checkDuplicateIds(allProducts) {
  const productIds = new Set();

  for (const currentProduct of allProducts) {
    if (productIds.has(currentProduct.id)) {
      throw new Error(
        "Duplicate product ID: " + currentProduct.id
      );
    }

    productIds.add(currentProduct.id);
  }
}

// Check for collection slug collisions.
export function checkCollectionSlugs(productsByCollection) {
  const collectionSlugs = new Set();

  for (const collectionName of productsByCollection.keys()) {
    const collectionSlug = createSlug(collectionName);

    if (collectionSlug === "") {
      throw new Error(
        "Invalid collection name: " + collectionName
      );
    }

    if (collectionSlugs.has(collectionSlug)) {
      throw new Error(
        "Duplicate collection slug: " + collectionSlug
      );
    }

    collectionSlugs.add(collectionSlug);
  }
}

// Write JSON data to a file.
export async function writeJsonFile(filePath, dataToWrite) {
  await fs.ensureDir(path.dirname(filePath));

  const prettyJson = JSON.stringify(dataToWrite, null, 2);

  await fs.writeFile(
    filePath,
    prettyJson + "\n",
    "utf8"
  );
}

/**********************
* MAIN BUILD FUNCTION *
**********************/

// Build complete API files with validation and statistics.
export async function buildApiFiles() {
  const commandArguments = process.argv.slice(2);
  const isCheckOnlyMode = commandArguments.includes("--check");

  const csvRows = await readCsvFile(CSV_FILE);
  const jsonSchema = await loadJsonSchema();

  if (csvRows.length === 0) {
    throw new Error("The CSV file contains no products.");
  }

  const ajvValidator = new Ajv({
    allErrors: true
  });

  addFormats(ajvValidator);

  const validateProduct = ajvValidator.compile(jsonSchema);

  const allProducts = [];
  let totalWarnings = 0;

  // Convert and validate all products.
  for (const currentRow of csvRows) {
    const currentProduct = convertRowToProduct(currentRow);

    if (!validateProduct(currentProduct)) {
      throw new Error(
        "Validation error for product " +
        currentProduct.id +
        ": " +
        JSON.stringify(validateProduct.errors)
      );
    }

    const imageExists = await checkProductImage(
      currentRow.image
    );

    if (!imageExists) {
      console.warn(
        "WARNING: Product " +
        currentProduct.id +
        " image missing -> " +
        currentRow.image
      );

      totalWarnings++;
    }

    allProducts.push(currentProduct);
  }

  // Check product IDs.
  checkDuplicateIds(allProducts);

  // Sort products by ID.
  allProducts.sort((firstProduct, secondProduct) => {
    return firstProduct.id - secondProduct.id;
  });

  // Group products by collection.
  const productsByCollection = groupProductsByProperty(
    allProducts,
    "collection"
  );

  checkCollectionSlugs(productsByCollection);

  // Stop here when running in check-only mode.
  if (isCheckOnlyMode) {
    console.log("Verification completed.");
    console.log("Products: " + allProducts.length);
    console.log("Warnings: " + totalWarnings);

    return;
  }

  // Remove previously generated API files.
  await fs.emptyDir(OUTPUT_DIRECTORY);

  // Generate the complete product list.
  await writeJsonFile(
    path.join(OUTPUT_DIRECTORY, "products.json"),
    allProducts
  );

  // Generate individual product files.
  for (const currentProduct of allProducts) {
    await writeJsonFile(
      path.join(
        OUTPUT_DIRECTORY,
        "products",
        currentProduct.id + ".json"
      ),
      currentProduct
    );
  }

  // Generate collection files.
  for (const [collectionName, products] of productsByCollection) {
    const collectionSlug = createSlug(collectionName);

    await writeJsonFile(
      path.join(
        OUTPUT_DIRECTORY,
        "collections",
        collectionSlug + ".json"
      ),
      products
    );
  }

  // Generate API metadata.
  const metadataObject = {
    version: API_VERSION,
    generated_at: new Date().toISOString(),
    counts: {
      products: allProducts.length,
      ranges: groupProductsByProperty(
        allProducts,
        "range"
      ).size,
      collections: productsByCollection.size,
      sets: groupProductsByProperty(
        allProducts,
        "set"
      ).size,
      editions: groupProductsByProperty(
        allProducts,
        "edition"
      ).size
    },
    ranges: createPropertyStatistics(
      allProducts,
      "range"
    ),
    collections: createPropertyStatistics(
      allProducts,
      "collection"
    ),
    release_years: createPropertyStatistics(
      allProducts,
      "release_year"
    ),
    editions: createPropertyStatistics(
      allProducts,
      "edition"
    ),
    sets: createPropertyStatistics(
      allProducts,
      "set"
    ),
    ink_colors: createPropertyStatistics(
      allProducts,
      "ink_color"
    )
  };

  await writeJsonFile(
    path.join(OUTPUT_DIRECTORY, "meta.json"),
    metadataObject
  );

  console.log("Build completed successfully.");
  console.log("Products: " + allProducts.length);
  console.log("Collections: " + productsByCollection.size);
  console.log("Warnings: " + totalWarnings);
}

// Run the build only when executed directly.
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(
    path.resolve(process.argv[1])
  ).href
) {
  buildApiFiles().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
