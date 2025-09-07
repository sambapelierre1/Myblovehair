const { neon } = require("@neondatabase/serverless");

const sql = neon(process.env.DATABASE_URL);

async function testTimeDisplay() {
  try {
    console.log("🧪 Test du système d'affichage des heures...");
    
    // Test Ghomas Pambou le 12 juillet
    const ghomasTest = await sql`
      SELECT id, employee_id, date, arrival_time, departure_time, hours_worked
      FROM employee_attendance
      WHERE employee_id = 12 AND date = '2025-07-12'
    `;
    
    if (ghomasTest.length > 0) {
      const record = ghomasTest[0];
      console.log("📊 Test Ghomas Pambou - 12 juillet 2025:");
      console.log(`  ID: ${record.id}`);
      console.log(`  Données SQL: ${record.arrival_time} - ${record.departure_time}`);
      
      // Simuler l'affichage comme dans le frontend
      const arrival = new Date(record.arrival_time);
      const departure = new Date(record.departure_time);
      
      // Test avec getHours() (ancien système - cause le décalage)
      const localHours = `${arrival.getHours()}:${arrival.getMinutes().toString().padStart(2, '0')} - ${departure.getHours()}:${departure.getMinutes().toString().padStart(2, '0')}`;
      
      // Test avec getUTCHours() (nouveau système - correct)
      const utcHours = `${arrival.getUTCHours()}:${arrival.getUTCMinutes().toString().padStart(2, '0')} - ${departure.getUTCHours()}:${departure.getUTCMinutes().toString().padStart(2, '0')}`;
      
      console.log(`  Affichage getHours() (ancien): ${localHours}`);
      console.log(`  Affichage getUTCHours() (nouveau): ${utcHours}`);
      
      // Vérifier que les heures UTC correspondent à ce qui était saisi
      const expectedHours = "8:34 - 20:15";
      const isCorrect = utcHours === expectedHours;
      
      console.log(`  Heures attendues: ${expectedHours}`);
      console.log(`  ✅ Correction réussie: ${isCorrect ? 'OUI' : 'NON'}`);
      
      if (isCorrect) {
        console.log("  🎯 Le système affiche maintenant les heures exactes saisies!");
      } else {
        console.log("  ⚠️ Le système nécessite encore des ajustements");
      }
    }
    
    // Test avec quelques autres employés récents
    console.log("\n🔍 Test d'autres employés récents...");
    const otherTests = await sql`
      SELECT id, employee_id, date, arrival_time, departure_time
      FROM employee_attendance
      WHERE date >= '2025-07-10' AND arrival_time IS NOT NULL
      ORDER BY date DESC, employee_id
      LIMIT 5
    `;
    
    for (const record of otherTests) {
      const arrival = new Date(record.arrival_time);
      const departure = new Date(record.departure_time);
      
      const utcHours = `${arrival.getUTCHours()}:${arrival.getUTCMinutes().toString().padStart(2, '0')} - ${departure.getUTCHours()}:${departure.getUTCMinutes().toString().padStart(2, '0')}`;
      
      console.log(`  Employé ${record.employee_id} - ${record.date.toISOString().split('T')[0]}: ${utcHours}`);
    }
    
    console.log("\n✅ Test terminé");
    
  } catch (error) {
    console.error("❌ Erreur:", error);
  }
}

testTimeDisplay();