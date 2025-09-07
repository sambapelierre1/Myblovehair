const { neon } = require("@neondatabase/serverless");

const sql = neon(process.env.DATABASE_URL);

async function analyzeAndFixTimes() {
  try {
    console.log("🔍 Analyse du problème de fuseau horaire...");
    
    // Analyser l'enregistrement de Ghomas Pambou du 12 juillet
    const ghomasToday = await sql`
      SELECT id, employee_id, date, arrival_time, departure_time, hours_worked
      FROM employee_attendance
      WHERE employee_id = 12 AND date = '2025-07-12'
    `;
    
    if (ghomasToday.length > 0) {
      const record = ghomasToday[0];
      console.log("📊 Données actuelles Ghomas Pambou 12 juillet:");
      console.log(`  ID: ${record.id}`);
      console.log(`  Données stockées: ${record.arrival_time} - ${record.departure_time}`);
      
      // Analyser les heures stockées
      const arrival = new Date(record.arrival_time);
      const departure = new Date(record.departure_time);
      
      // Affichage avec différentes méthodes
      console.log("🕐 Analyse des heures:");
      console.log(`  getHours(): ${arrival.getHours()}:${arrival.getMinutes().toString().padStart(2, '0')} - ${departure.getHours()}:${departure.getMinutes().toString().padStart(2, '0')}`);
      console.log(`  getUTCHours(): ${arrival.getUTCHours()}:${arrival.getUTCMinutes().toString().padStart(2, '0')} - ${departure.getUTCHours()}:${departure.getUTCMinutes().toString().padStart(2, '0')}`);
      
      // Vérifier le fuseau horaire
      const offset = arrival.getTimezoneOffset();
      console.log(`  Offset timezone: ${offset} minutes (${offset/60} heures)`);
      
      // Les heures saisies étaient 8:34 - 20:15, mais stockées 6:47 - 19:15
      // Cela indique un décalage de 1h47min pour l'arrivée et 1h pour le départ
      console.log("\n🎯 Heures attendues vs stockées:");
      console.log(`  Attendu: 8:34 - 20:15`);
      console.log(`  Stocké: 6:47 - 19:15`);
      console.log(`  Décalage: -1h47min / -1h`);
      
      // Corriger cette entrée avec les vraies heures
      const correctArrival = '2025-07-12 08:34:00';
      const correctDeparture = '2025-07-12 20:15:00';
      
      await sql`
        UPDATE employee_attendance
        SET arrival_time = ${correctArrival},
            departure_time = ${correctDeparture},
            hours_worked = 11.68
        WHERE id = ${record.id}
      `;
      
      console.log("✅ Correction appliquée pour Ghomas Pambou 12 juillet");
    }
    
    // Analyser tous les enregistrements récents pour détecter le pattern
    console.log("\n🔄 Analyse des enregistrements récents...");
    const recentRecords = await sql`
      SELECT id, employee_id, date, arrival_time, departure_time
      FROM employee_attendance
      WHERE date >= '2025-07-10' AND arrival_time IS NOT NULL
      ORDER BY date DESC, employee_id
    `;
    
    console.log(`📋 Trouvé ${recentRecords.length} enregistrements récents`);
    
    // Analyser chaque enregistrement pour détecter les décalages
    for (const record of recentRecords) {
      const arrival = new Date(record.arrival_time);
      const departure = new Date(record.departure_time);
      
      const arrivalHours = arrival.getHours();
      const departureHours = departure.getHours();
      
      // Détecter si les heures semblent décalées (avant 8h ou après 21h)
      if (arrivalHours < 7 || departureHours > 21) {
        console.log(`⚠️ Décalage détecté - Employé ${record.employee_id} - ${record.date.toISOString().split('T')[0]}`);
        console.log(`   Heures actuelles: ${arrivalHours}:${arrival.getMinutes().toString().padStart(2, '0')} - ${departureHours}:${departure.getMinutes().toString().padStart(2, '0')}`);
        
        // Corriger en ajoutant 1 heure
        const correctedArrival = new Date(arrival.getTime() + 60 * 60 * 1000);
        const correctedDeparture = new Date(departure.getTime() + 60 * 60 * 1000);
        
        const newArrivalTime = correctedArrival.toISOString().slice(0, 19).replace('T', ' ');
        const newDepartureTime = correctedDeparture.toISOString().slice(0, 19).replace('T', ' ');
        
        console.log(`   Correction: ${correctedArrival.getHours()}:${correctedArrival.getMinutes().toString().padStart(2, '0')} - ${correctedDeparture.getHours()}:${correctedDeparture.getMinutes().toString().padStart(2, '0')}`);
        
        await sql`
          UPDATE employee_attendance
          SET arrival_time = ${newArrivalTime},
              departure_time = ${newDepartureTime}
          WHERE id = ${record.id}
        `;
      }
    }
    
    console.log("\n✅ Analyse et correction terminées");
    
  } catch (error) {
    console.error("❌ Erreur:", error);
  }
}

analyzeAndFixTimes();