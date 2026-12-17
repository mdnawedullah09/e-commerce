const Product = require('../models/Product');
const Cart = require('../models/Cart');
const fallbackFakeStoreProducts = require('../data/fakeStoreProducts.json');

let inFlightSeedPromise = null;

// Check that product images use a browser-supported URL.
function isValidImageUrl(imageUrl) {
  try {
    const url = new URL(imageUrl);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch (error) {
    return false;
  }
}

// Show products with optional search, category, price, and page filters.
async function listProducts(req, res) {
  try {
    const filter = {};
    const { search, category, minPrice, maxPrice } = req.query;

    if (category !== undefined && (typeof category !== 'string' || category.length > 100)) {
      return res.status(400).json({ message: 'Category must be 100 characters or fewer.' });
    }
    if (category) {
      filter.category = category;
    }

    if (minPrice !== undefined || maxPrice !== undefined) {
      filter.price = {};

      if (minPrice !== undefined) {
        if (typeof minPrice !== 'string' || minPrice.trim() === '') {
          return res.status(400).json({ message: 'minPrice must be a non-negative number.' });
        }
        const minimumPrice = Number(minPrice);
        if (!Number.isFinite(minimumPrice) || minimumPrice < 0) {
          return res.status(400).json({ message: 'minPrice must be a non-negative number.' });
        }
        filter.price.$gte = minimumPrice;
      }

      if (maxPrice !== undefined) {
        if (typeof maxPrice !== 'string' || maxPrice.trim() === '') {
          return res.status(400).json({ message: 'maxPrice must be a non-negative number.' });
        }
        const maximumPrice = Number(maxPrice);
        if (!Number.isFinite(maximumPrice) || maximumPrice < 0) {
          return res.status(400).json({ message: 'maxPrice must be a non-negative number.' });
        }
        filter.price.$lte = maximumPrice;
      }

      if (
        filter.price.$gte !== undefined &&
        filter.price.$lte !== undefined &&
        filter.price.$gte > filter.price.$lte
      ) {
        return res.status(400).json({ message: 'minPrice cannot be greater than maxPrice.' });
      }
    }

    if (search) {
      if (typeof search !== 'string' || search.length > 100) {
        return res.status(400).json({ message: 'Search must be 100 characters or fewer.' });
      }
      const safeSearch = String(search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$or = [
        { name: { $regex: safeSearch, $options: 'i' } },
        { description: { $regex: safeSearch, $options: 'i' } },
      ];
    }

    const page = req.query.page === undefined ? 1 : Number(req.query.page);
    const limit = req.query.limit === undefined ? 20 : Number(req.query.limit);
    if (!Number.isInteger(page) || page < 1 || !Number.isInteger(limit) || limit < 1 || limit > 100) {
      return res.status(400).json({ message: 'Page must be positive and limit must be between 1 and 100.' });
    }
    const products = await Product.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);
    const total = await Product.countDocuments(filter);

    return res.json({
      products,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
}

function buildFakeStoreOperations(externalProducts) {
  if (!Array.isArray(externalProducts) || externalProducts.length === 0) {
    throw new Error('Fake Store API returned no products.');
  }

  return externalProducts.map((product) => {
    if (
      !Number.isSafeInteger(product.id) ||
      product.id < 1 ||
      typeof product.title !== 'string' ||
      typeof product.description !== 'string' ||
      typeof product.category !== 'string' ||
      typeof product.image !== 'string' ||
      !Number.isFinite(product.price) ||
      product.price < 0 ||
      !isValidImageUrl(product.image)
    ) {
      throw new Error('Fake Store API returned an invalid product.');
    }

    return {
      updateOne: {
        filter: { sourceId: product.id },
        update: {
          $set: {
            name: product.title,
            description: product.description,
            price: product.price,
            category: product.category,
            imageUrl: product.image,
          },
          $setOnInsert: { sourceId: product.id, stock: 100 },
        },
        upsert: true,
      },
    };
  });
}

// Fetch live products from Fake Store API, falling back to the bundled snapshot if blocked or unreachable.
async function fetchFakeStoreOperations() {
  try {
    const response = await fetch('https://fakestoreapi.com/products', {
      signal: AbortSignal.timeout(10_000),
      headers: {
        Accept: 'application/json',
        'User-Agent': 'Mozilla/5.0 (compatible; KartBazaar/1.0)',
      },
    });
    if (!response.ok) {
      throw new Error(`Fake Store API responded with status ${response.status}`);
    }

    const externalProducts = await response.json();
    return {
      operations: buildFakeStoreOperations(externalProducts),
      source: 'live',
    };
  } catch (error) {
    console.warn(`Fake Store API live fetch failed (${error.message}); using bundled fallback catalog.`);
    return {
      operations: buildFakeStoreOperations(fallbackFakeStoreProducts),
      source: 'fallback',
    };
  }
}

async function syncFakeStoreCatalog() {
  const { operations, source } = await fetchFakeStoreOperations();
  await Product.bulkWrite(operations);
  return { imported: operations.length, source };
}

// Import Fake Store API products into the database so they use the normal cart and checkout flow.
async function importFakeStoreProducts(req, res) {
  try {
    const { imported, source } = await syncFakeStoreCatalog();
    return res.json({
      message: source === 'live'
        ? 'Fake Store products are ready in the catalog.'
        : 'Fake Store sample products are ready in the catalog.',
      imported,
      source,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
}

// Seed the public demo catalog once, without allowing this endpoint to replace store data.
async function seedFakeStoreProducts(req, res) {
  try {
    if (!inFlightSeedPromise) {
      inFlightSeedPromise = (async () => {
        const existingProduct = await Product.exists({});
        if (existingProduct) {
          return { message: 'The catalog already contains products.', imported: 0 };
        }
        const { imported, source } = await syncFakeStoreCatalog();
        return {
          message: source === 'live'
            ? 'Fake Store products are ready in the catalog.'
            : 'Fake Store sample products are ready in the catalog.',
          imported,
          source,
        };
      })().finally(() => {
        inFlightSeedPromise = null;
      });
    }

    const result = await inFlightSeedPromise;
    return res.json(result);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
}

// Find and return one product by its ID.
async function getProduct(req, res) {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found.' });
    }
    return res.json({ product });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
}

// Add a product to the store.
async function createProduct(req, res) {
  try {
    const { name, description, price, category, stock, imageUrl } = req.body || {};
    if (
      typeof name !== 'string' ||
      typeof description !== 'string' ||
      typeof category !== 'string' ||
      typeof imageUrl !== 'string' ||
      price === undefined ||
      stock === undefined
    ) {
      return res.status(400).json({ message: 'All product fields are required.' });
    }
    if (!name.trim() || !description.trim() || !category.trim() || !imageUrl.trim()) {
      return res.status(400).json({ message: 'Product text fields cannot be empty.' });
    }
    if (
      typeof price !== 'number' ||
      price < 0 ||
      price > Number.MAX_SAFE_INTEGER / 100 ||
      !Number.isFinite(price)
    ) {
      return res.status(400).json({ message: 'Price must be a non-negative number.' });
    }
    if (!Number.isSafeInteger(stock) || stock < 0) {
      return res.status(400).json({ message: 'Stock must be a non-negative whole number.' });
    }
    if (!isValidImageUrl(imageUrl)) {
      return res.status(400).json({ message: 'Image URL must use HTTP or HTTPS.' });
    }

    const product = new Product({ name, description, price, category, stock, imageUrl });
    await product.save();
    return res.status(201).json({ product });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
}

// Update the fields provided for an existing product.
async function updateProduct(req, res) {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found.' });
    }

    const { name, description, price, category, stock, imageUrl } = req.body || {};
    if (
      name === undefined &&
      description === undefined &&
      price === undefined &&
      category === undefined &&
      stock === undefined &&
      imageUrl === undefined
    ) {
      return res.status(400).json({ message: 'Provide at least one product field to update.' });
    }
    if (
      price !== undefined &&
      (
        typeof price !== 'number' ||
        price < 0 ||
        price > Number.MAX_SAFE_INTEGER / 100 ||
        !Number.isFinite(price)
      )
    ) {
      return res.status(400).json({ message: 'Price must be a non-negative number.' });
    }
    if (stock !== undefined && (!Number.isSafeInteger(stock) || stock < 0)) {
      return res.status(400).json({ message: 'Stock must be a non-negative whole number.' });
    }
    if (imageUrl !== undefined && (typeof imageUrl !== 'string' || !isValidImageUrl(imageUrl))) {
      return res.status(400).json({ message: 'Image URL must use HTTP or HTTPS.' });
    }
    if (name !== undefined && typeof name !== 'string') {
      return res.status(400).json({ message: 'Name must be text.' });
    }
    if (description !== undefined && typeof description !== 'string') {
      return res.status(400).json({ message: 'Description must be text.' });
    }
    if (category !== undefined && typeof category !== 'string') {
      return res.status(400).json({ message: 'Category must be text.' });
    }

    if (name !== undefined) product.name = name;
    if (description !== undefined) product.description = description;
    if (price !== undefined) product.price = price;
    if (category !== undefined) product.category = category;
    if (stock !== undefined) product.stock = stock;
    if (imageUrl !== undefined) product.imageUrl = imageUrl;

    await product.save();
    return res.json({ product });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
}

// Delete a product and remove it from customers' carts.
async function deleteProduct(req, res) {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found.' });
    }

    const carts = await Cart.find();
    for (const cart of carts) {
      cart.items = cart.items.filter((item) => item.product.toString() !== product._id.toString());
      await cart.save();
    }

    return res.json({ message: 'Product deleted.' });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
}

module.exports = {
  listProducts,
  importFakeStoreProducts,
  seedFakeStoreProducts,
  getProduct,
  createProduct,
  updateProduct,
  deleteProduct,
};
