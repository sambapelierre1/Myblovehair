const { neon } = require("@neondatabase/serverless");

const sql = neon(process.env.DATABASE_URL);

async function finalTimeAdjustment() {
  try {
    console.log("Correction finale des heures d'attendance...");

    // Vérifier et corriger les enregistrements avec des dates incorrectes
    const problematicRecords = await sql`
      SELECT id, employee_id, date, arrival_time, departure_time
      FROM employee_attendance
      WHERE date >= '2025-06-01' AND date <= '2025-06-30'
        AND arrival_time IS NOT NULL 
        AND (
          (arrival_time::date != date::date)
          OR (departure_time::date != date::date)
        )
      ORDER BY date, employee_id
    `;

    console.log(`Trouvé ${problematicRecords.length} enregistrements avec des dates incorrectes`);

    // Corriger chaque enregistrement
    for (const record of problematicRecords) {
      const correctDate = record.date.toISOString().split('T')[0];
      
      // Extraire les heures et minutes des timestamps existants
      const arrivalTime = new Date(record.arrival_time);
      const departureTime = new Date(record.departure_time);
      
      const arrivalHours = arrivalTime.getHours();
      const arrivalMinutes = arrivalTime.getMinutes();
      
      const departureHours = departureTime.getHours();
      const departureMinutes = departureTime.getMinutes();
      
      // Créer les nouveaux timestamps avec la bonne date
      const newArrivalTime = `${correctDate} ${arrivalHours.toString().padStart(2, '0')}:${arrivalMinutes.toString().padStart(2, '0')}:00`;
      const newDepartureTime = `${correctDate} ${departureHours.toString().padStart(2, '0')}:${departureMinutes.toString().padStart(2, '0')}:00`;
      
      await sql`
        UPDATE employee_attendance
        SET arrival_time = ${newArrivalTime},
            departure_time = ${newDepartureTime}
        WHERE id = ${record.id}
      `;
      
      console.log(`Corrigé ID ${record.id}: ${newArrivalTime} - ${newDepartureTime}`);
    }

    // Vérification finale
    const verification = await sql`
      SELECT COUNT(*) as count
      FROM employee_attendance
      WHERE date >= '2025-06-01' AND date <= '2025-06-30'
        AND arrival_time IS NOT NULL
        AND (
          (arrival_time::date != date::date)
          OR (departure_time::date != date::date)
        )
    `;

    console.log(`Problèmes restants: ${verification[0].count}`);

    // Test spécifique pour Diafouka le 3 juin
    const diafoukaTest = await sql`
      SELECT id, employee_id, date, arrival_time, departure_time, is_present
      FROM employee_attendance
      WHERE employee_id = 14 AND date = '2025-06-03'
    `;

    if (diafoukaTest.length > 0) {
      const record = diafoukaTest[0];
      console.log("Test Diafouka 3 juin:");
      console.log(`  Présente: ${record.is_present}`);
      
      if (record.arrival_time && record.departure_time) {
        const arrival = new Date(record.arrival_time);
        const departure = new Date(record.departure_time);
        const arrivalTime = `${arrival.getHours()}:${arrival.getMinutes().toString().padStart(2, '0')}`;
        const departureTime = `${departure.getHours()}:${departure.getMinutes().toString().padStart(2, '0')}`;
        
        console.log(`  Heures: ${arrivalTime} - ${departureTime}`);
        console.log(`  Heures attendues: 8:44 - 20:00`);
        console.log(`  Correct: ${arrivalTime === '8:44' && departureTime === '20:0' ? 'OUI' : 'NON'}`);
      }
    }

    console.log("Correction terminée!");

  } catch (error) {
    console.error("Erreur:", error);
  }
}

finalTimeAdjustment();