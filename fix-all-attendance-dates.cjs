const { neon } = require("@neondatabase/serverless");

const sql = neon(process.env.DATABASE_URL);

async function fixAllAttendanceDates() {
  try {
    console.log("🔍 Correction complète des dates d'attendance...");
    
    // Analyser tous les enregistrements avec des heures incorrectes
    const allRecords = await sql`
      SELECT id, employee_id, date, arrival_time, departure_time, hours_worked
      FROM employee_attendance
      WHERE date >= '2025-06-01' AND arrival_time IS NOT NULL
      ORDER BY date DESC, employee_id
    `;
    
    console.log(`📋 Trouvé ${allRecords.length} enregistrements avec des heures`);
    
    let correctedCount = 0;
    
    for (const record of allRecords) {
      const arrival = new Date(record.arrival_time);
      const departure = new Date(record.departure_time);
      
      const arrivalHours = arrival.getHours();
      const departureHours = departure.getHours();
      
      // Détecter les heures problématiques (trop tôt ou trop tard)
      const needsCorrection = arrivalHours < 7 || departureHours > 21 || arrivalHours > 20;
      
      if (needsCorrection) {
        console.log(`⚠️ Correction nécessaire - Employé ${record.employee_id} - ${record.date.toISOString().split('T')[0]}`);
        console.log(`   Heures actuelles: ${arrivalHours}:${arrival.getMinutes().toString().padStart(2, '0')} - ${departureHours}:${departure.getMinutes().toString().padStart(2, '0')}`);
        
        // Appliquer la correction appropriée
        let correctedArrival, correctedDeparture;
        
        if (arrivalHours < 7) {
          // Décalage vers le haut d'1 heure
          correctedArrival = new Date(arrival.getTime() + 60 * 60 * 1000);
          correctedDeparture = new Date(departure.getTime() + 60 * 60 * 1000);
        } else if (arrivalHours > 20) {
          // Décalage vers le bas d'1 heure
          correctedArrival = new Date(arrival.getTime() - 60 * 60 * 1000);
          correctedDeparture = new Date(departure.getTime() - 60 * 60 * 1000);
        } else {
          // Garder les heures actuelles
          correctedArrival = arrival;
          correctedDeparture = departure;
        }
        
        // Assurer que les heures sont dans la plage attendue
        const finalArrivalHours = correctedArrival.getHours();
        const finalDepartureHours = correctedDeparture.getHours();
        
        if (finalArrivalHours >= 7 && finalArrivalHours <= 10 && finalDepartureHours >= 18 && finalDepartureHours <= 21) {
          const newArrivalTime = correctedArrival.toISOString().slice(0, 19).replace('T', ' ');
          const newDepartureTime = correctedDeparture.toISOString().slice(0, 19).replace('T', ' ');
          
          // Calculer les heures travaillées
          const hoursWorked = (correctedDeparture.getTime() - correctedArrival.getTime()) / (1000 * 60 * 60);
          
          console.log(`   Correction: ${finalArrivalHours}:${correctedArrival.getMinutes().toString().padStart(2, '0')} - ${finalDepartureHours}:${correctedDeparture.getMinutes().toString().padStart(2, '0')}`);
          console.log(`   Heures travaillées: ${hoursWorked.toFixed(2)}h`);
          
          await sql`
            UPDATE employee_attendance
            SET arrival_time = ${newArrivalTime},
                departure_time = ${newDepartureTime},
                hours_worked = ${hoursWorked}
            WHERE id = ${record.id}
          `;
          
          correctedCount++;
        } else {
          console.log(`   ⚠️ Heures toujours problématiques après correction, ignoré`);
        }
      }
    }
    
    console.log(`✅ Correction terminée : ${correctedCount} enregistrements corrigés sur ${allRecords.length}`);
    
    // Vérification finale
    const remainingIssues = await sql`
      SELECT COUNT(*) as count
      FROM employee_attendance
      WHERE date >= '2025-06-01' AND arrival_time IS NOT NULL
        AND (
          EXTRACT(HOUR FROM arrival_time) < 7 
          OR EXTRACT(HOUR FROM departure_time) > 21
          OR EXTRACT(HOUR FROM arrival_time) > 20
        )
    `;
    
    console.log(`🔍 Problèmes restants: ${remainingIssues[0].count}`);
    
  } catch (error) {
    console.error("❌ Erreur:", error);
  }
}

fixAllAttendanceDates();