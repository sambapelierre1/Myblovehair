// Test simple pour vérifier l'analyse des produits
const testProductAnalysis = () => {
  // Simuler des données comme celles de l'API
  const products = [
    { id: 54, name: "LA ROCHE POSAY CICAPLAST B5", price: 11475, costPrice: 4500 },
    { id: 118, name: "ORDINARY ALPHA ARBUTIN", price: 21250, costPrice: 8000 },
    { id: 161, name: "COSRX GEL NETTOYANT", price: 15975, costPrice: 6500 }
  ];

  const sales = [
    {
      id: 154,
      date: "2025-07-24T18:34:10.785Z",
      items: [
        { id: 161, name: "COSRX GEL NETTOYANT", type: "product", price: 15975, quantity: 1 },
        { id: 118, name: "ORDINARY ALPHA ARBUTIN", type: "product", price: 21250, quantity: 1 },
        { id: 54, name: "LA ROCHE POSAY CICAPLAST B5", type: "product", price: 11475, quantity: 1 }
      ]
    }
  ];

  console.log("=== TEST ANALYSIS ===");
  console.log("Products:", products.length);
  console.log("Sales:", sales.length);

  // Créer une map des produits
  const productMap = new Map();
  products.forEach(product => {
    productMap.set(product.id, {
      id: product.id,
      name: product.name,
      costPrice: product.costPrice,
      salePrice: product.price,
      totalQuantitySold: 0,
      totalRevenue: 0,
      totalProfit: 0,
      profitMargin: 0
    });
  });

  console.log("Product map initialized with:", Array.from(productMap.keys()));

  // Analyser les ventes
  sales.forEach(sale => {
    console.log(`Processing sale ${sale.id}`);
    
    sale.items.forEach(item => {
      console.log(`  Item: ${item.name} (type: ${item.type}, id: ${item.id})`);
      
      if (item.type === 'product' && productMap.has(item.id)) {
        const product = productMap.get(item.id);
        const quantity = item.quantity || 1;
        const revenue = item.price * quantity;
        const cost = product.costPrice * quantity;
        const profit = revenue - cost;
        
        console.log(`    MATCH! Revenue: ${revenue}, Cost: ${cost}, Profit: ${profit}`);

        productMap.set(item.id, {
          ...product,
          totalQuantitySold: product.totalQuantitySold + quantity,
          totalRevenue: product.totalRevenue + revenue,
          totalProfit: product.totalProfit + profit
        });
      }
    });
  });

  // Calculer les résultats finaux
  const result = Array.from(productMap.values())
    .filter(product => product.totalQuantitySold > 0)
    .map(product => ({
      ...product,
      profitMargin: product.totalRevenue > 0 ? (product.totalProfit / product.totalRevenue) * 100 : 0
    }));

  console.log("Final results:", result);
  
  const totals = result.reduce((acc, product) => ({
    totalRevenue: acc.totalRevenue + product.totalRevenue,
    totalProfit: acc.totalProfit + product.totalProfit,
    totalQuantitySold: acc.totalQuantitySold + product.totalQuantitySold
  }), { totalRevenue: 0, totalProfit: 0, totalQuantitySold: 0 });

  console.log("Totals:", totals);
  return { result, totals };
};

testProductAnalysis();