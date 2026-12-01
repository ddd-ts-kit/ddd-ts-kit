/** One message for the two inner layers, as the checker writes it. */
export const OUTER_ENTRY_MESSAGE =
  '{{importer}} imports "{{specifier}}", {{what}}: allowing "{{name}}" does not allow its entries for an outer layer, adapters, wiring and test doubles. Import it where it belongs: a port of the use cases in application/, an adapter or the wiring in infrastructure/ or src/platform, a test double in a test.';
