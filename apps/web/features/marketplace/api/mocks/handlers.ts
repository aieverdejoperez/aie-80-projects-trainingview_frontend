// MSW handlers — marketplace (R042 · catálogo + carrito + checkout).
// Doctrina API-ready: cada componente llama función tipada del contrato; MSW resuelve aquí.
//
// FRONTEND-FIRST: el backend (AppApi) NO expone ninguna ruta de marketplace. El
// contrato Zod (.strict()) + estos mocks SON la spec ejecutable que el backend
// (Pedro) debe cumplir. Los fixtures están construidos para validar contra los
// response schemas strict de los contracts.
//
// Cubre los 7 endpoints declarados en features/marketplace/api/contracts/:
//   GET    marketplace/products
//   GET    marketplace/products/{id}
//   GET    marketplace/cart
//   POST   marketplace/cart/items
//   PATCH  marketplace/cart/items/{productId}
//   DELETE marketplace/cart/items/{productId}
//   POST   marketplace/checkout

import { getApiBaseUrl } from '@/lib/api/base-url';
import { http, HttpResponse } from 'msw';
import cartFx from './fixtures/cart.json';
import checkoutFx from './fixtures/checkout.json';
import productsFx from './fixtures/products.json';

const API = getApiBaseUrl();

export const marketplaceHandlers = [
  // GET marketplace/products?category → ProductsResponse
  // Mock transport: filtra por category si llega; suficiente como spec ejecutable.
  http.get(`${API}/marketplace/products`, ({ request }) => {
    const category = new URL(request.url).searchParams.get('category');
    if (!category) return HttpResponse.json(productsFx);
    return HttpResponse.json({
      ...productsFx,
      products: productsFx.products.filter((product) => product.category === category),
    });
  }),

  // GET marketplace/products/{id} → ProductDetailResponse
  http.get(`${API}/marketplace/products/:id`, ({ params }) => {
    const product = productsFx.products.find((candidate) => candidate.id === params.id);
    if (!product) return new HttpResponse(null, { status: 404 });
    return HttpResponse.json(product);
  }),

  // GET marketplace/cart → CartResponse
  http.get(`${API}/marketplace/cart`, () => HttpResponse.json(cartFx)),

  // POST marketplace/cart/items → CartResponse (carrito recalculado)
  http.post(`${API}/marketplace/cart/items`, () => HttpResponse.json(cartFx)),

  // PATCH marketplace/cart/items/{productId} → CartResponse (carrito recalculado)
  http.patch(`${API}/marketplace/cart/items/:productId`, () => HttpResponse.json(cartFx)),

  // DELETE marketplace/cart/items/{productId} → CartResponse (carrito recalculado)
  http.delete(`${API}/marketplace/cart/items/:productId`, () => HttpResponse.json(cartFx)),

  // POST marketplace/checkout → CheckoutResponse
  http.post(`${API}/marketplace/checkout`, () => HttpResponse.json(checkoutFx)),
];
