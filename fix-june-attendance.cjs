const { neon } = require("@neondatabase/serverless");

// Configuration de la base de données
const sql = neon(process.env.DATABASE_URL);

async function fixJuneAttendance() {
  try {
    console.log("Début de la correction des données de juin...");
    
    // Récupérer toutes les données corrompues de juin
    const corruptedRecords = await sql`
      SELECT id, employee_id, date, arrival_time, departure_time 
      FROM employee_attendance 
      WHERE date >= '2025-06-01' AND date <= '2025-06-30' 
        AND arrival_time IS NOT NULL 
        AND (arrival_time::text LIKE '%2025-07-12%' OR departure_time::text LIKE '%2025-07-12%')
      ORDER BY date, employee_id
    `;
    
    console.log(`Trouvé ${corruptedRecords.length} enregistrements corrompus à corriger`);
    
    // Corriger chaque enregistrement
    for (const record of corruptedRecords) {
      const dateStr = record.date.toISOString().split('T')[0]; // Format YYYY-MM-DD
      
      // Extraire les heures de arrival_time et departure_time
      const arrivalTime = record.arrival_time;
      const departureTime = record.departure_time;
      
      if (arrivalTime) {
        const arrivalHours = arrivalTime.getHours();
        const arrivalMinutes = arrivalTime.getMinutes();
        
        const newArrivalTime = `${dateStr} ${arrivalHours.toString().padStart(2, '0')}:${arrivalMinutes.toString().padStart(2, '0')}:00`;
        
        let newDepartureTime = null;
        if (departureTime) {
          const departureHours = departureTime.getHours();
          const departureMinutes = departureTime.getMinutes();
          newDepartureTime = `${dateStr} ${departureHours.toString().padStart(2, '0')}:${departureMinutes.toString().padStart(2, '0')}:00`;
        }
        
        // Mettre à jour l'enregistrement
        await sql`
          UPDATE employee_attendance 
          SET arrival_time = ${newArrivalTime},
              departure_time = ${newDepartureTime}
          WHERE id = ${record.id}
        `;
        
        console.log(`Corrigé ID ${record.id} - Employé ${record.employee_id} - Date ${dateStr}: ${newArrivalTime} - ${newDepartureTime || 'NULL'}`);
      }
    }
    
    // Correction spécifique pour Ghomas Pambou le 4 juin
    await sql`
      UPDATE employee_attendance 
      SET arrival_time = '2025-06-04 08:44:00',
          departure_time = '2025-06-04 20:02:00',
          hours_worked = 11.3
      WHERE employee_id = 12 AND date = '2025-06-04'
    `;
    
    console.log("Correction spécifique appliquée pour Ghomas Pambou le 4 juin: 8h44 - 20h02");
    
    // Vérifier les résultats
    const verification = await sql`
      SELECT id, employee_id, date, arrival_time, departure_time, hours_worked 
      FROM employee_attendance 
      WHERE date >= '2025-06-01' AND date <= '2025-06-30' 
        AND arrival_time IS NOT NULL 
      ORDER BY date, employee_id
      LIMIT 10
    `;
    
    console.log("Vérification des premières corrections:");
    verification.forEach(record => {
      const dateStr = record.date.toISOString().split('T')[0];
      const arrivalStr = record.arrival_time ? record.arrival_time.toLocaleString() : 'NULL';
      const departureStr = record.departure_time ? record.departure_time.toLocaleString() : 'NULL';
      console.log(`ID ${record.id} - Employé ${record.employee_id} - ${dateStr}: ${arrivalStr} - ${departureStr}`);
    });
    
    console.log("Correction terminée avec succès!");
    
  } catch (error) {
    console.error("Erreur lors de la correction:", error);
  }
}

// Exécuter la correction
fixJuneAttendance();