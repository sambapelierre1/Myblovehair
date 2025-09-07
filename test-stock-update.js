// Test de mise à jour du stock
const { updateProductStock } = require('./server/stock-update');

// Simuler une vente
const saleItems = [
  {
    id: 1,
    type: 'product',
    name: 'Shampooing XXL',
    quantity: 1
  },
  {
    id: 2,
    type: 'product',
    name: 'Après-shampooing',
    quantity: 2
  }
];

// Tester la mise à jour
async function testStockUpdate() {
  try {
    console.log('Test de mise à jour du stock...');
    await updateProductStock(saleItems);
    console.log('Mise à jour du stock terminée avec succès');
  } catch (error) {
    console.error('Erreur lors du test:', error);
  }
}

testStockUpdate();