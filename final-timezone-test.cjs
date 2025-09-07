const { neon } = require("@neondatabase/serverless");

const sql = neon(process.env.DATABASE_URL);

// Simulation exacte de la fonction formatTimeForDisplay
function formatTimeForDisplay(date) {
  if (!date) return '';
  
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  
  // Utiliser getUTCHours() et getUTCMinutes() pour afficher l'heure exacte 
  // sans conversion de fuseau horaire (évite le décalage)
  const hours = dateObj.getUTCHours();
  const minutes = dateObj.getUTCMinutes();
  
  return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
}

async function finalTimezoneTest() {
  try {
    console.log("🔍 TEST FINAL - Vérification complète du système de fuseau horaire");
    console.log("=" * 80);
    
    // Récupérer les données de Ghomas Pambou
    const ghomasData = await sql`
      SELECT id, employee_id, date, arrival_time, departure_time, hours_worked
      FROM employee_attendance
      WHERE employee_id = 12 AND date = '2025-07-12'
    `;
    
    if (ghomasData.length === 0) {
      console.log("❌ Aucune donnée trouvée pour Ghomas Pambou le 12 juillet");
      return;
    }
    
    const record = ghomasData[0];
    console.log("📊 DONNÉES BRUTES DE LA BASE:");
    console.log(`  ID: ${record.id}`);
    console.log(`  Employé: ${record.employee_id}`);
    console.log(`  Date: ${record.date}`);
    console.log(`  Arrivée: ${record.arrival_time}`);
    console.log(`  Départ: ${record.departure_time}`);
    console.log(`  Heures travaillées: ${record.hours_worked}`);
    
    console.log("\n🧪 TESTS D'AFFICHAGE:");
    
    // Test 1: Simulation de l'environnement serveur (UTC)
    console.log("1. Test serveur (UTC):");
    const serverArrival = new Date(record.arrival_time);
    const serverDeparture = new Date(record.departure_time);
    
    console.log(`  Date object arrivée: ${serverArrival}`);
    console.log(`  Date object départ: ${serverDeparture}`);
    console.log(`  getHours(): ${serverArrival.getHours()}:${serverArrival.getMinutes().toString().padStart(2, '0')}`);
    console.log(`  getUTCHours(): ${serverArrival.getUTCHours()}:${serverArrival.getUTCMinutes().toString().padStart(2, '0')}`);
    
    // Test 2: Fonction formatTimeForDisplay (corrigée)
    console.log("\n2. Test formatTimeForDisplay (fonction corrigée):");
    const formattedArrival = formatTimeForDisplay(record.arrival_time);
    const formattedDeparture = formatTimeForDisplay(record.departure_time);
    
    console.log(`  Arrivée formatée: ${formattedArrival}`);
    console.log(`  Départ formaté: ${formattedDeparture}`);
    console.log(`  Affichage complet: ${formattedArrival} - ${formattedDeparture}`);
    
    // Test 3: Vérification de la correction
    console.log("\n3. Vérification de la correction:");
    const expectedDisplay = "08:34 - 20:15";
    const actualDisplay = `${formattedArrival} - ${formattedDeparture}`;
    
    console.log(`  Attendu: ${expectedDisplay}`);
    console.log(`  Obtenu: ${actualDisplay}`);
    console.log(`  ✅ Correct: ${actualDisplay === expectedDisplay ? 'OUI' : 'NON'}`);
    
    // Test 4: Simulation différents fuseaux horaires
    console.log("\n4. Test de différents fuseaux horaires:");
    
    // Simuler GMT+1 (Congo/France)
    const gmtPlus1Offset = 1 * 60 * 60 * 1000;
    const localTime = new Date(serverArrival.getTime() + gmtPlus1Offset);
    
    console.log(`  Heure locale GMT+1: ${localTime.getHours()}:${localTime.getMinutes().toString().padStart(2, '0')}`);
    console.log(`  Avec getHours() (problématique): ${localTime.getHours()}:${localTime.getMinutes().toString().padStart(2, '0')}`);
    console.log(`  Avec getUTCHours() (correct): ${serverArrival.getUTCHours()}:${serverArrival.getUTCMinutes().toString().padStart(2, '0')}`);
    
    // Test 5: Vérification des autres employés
    console.log("\n5. Test des autres employés du 12 juillet:");
    const allTodayRecords = await sql`
      SELECT employee_id, arrival_time, departure_time
      FROM employee_attendance
      WHERE date = '2025-07-12' AND arrival_time IS NOT NULL
      ORDER BY employee_id
    `;
    
    allTodayRecords.forEach(emp => {
      const empArrival = formatTimeForDisplay(emp.arrival_time);
      const empDeparture = formatTimeForDisplay(emp.departure_time);
      console.log(`  Employé ${emp.employee_id}: ${empArrival} - ${empDeparture}`);
    });
    
    console.log("\n" + "=" * 80);
    console.log("🎯 CONCLUSION:");
    if (actualDisplay === expectedDisplay) {
      console.log("✅ Le système fonctionne correctement !");
      console.log("✅ Les heures s'affichent exactement comme saisies");
      console.log("✅ Pas de décalage de fuseau horaire");
    } else {
      console.log("❌ Il y a encore un problème d'affichage");
      console.log("❌ Vérifiez le cache du navigateur ou les imports");
    }
    
  } catch (error) {
    console.error("❌ Erreur lors du test:", error);
  }
}

finalTimezoneTest();