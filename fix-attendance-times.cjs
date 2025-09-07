const { neon } = require('@neondatabase/serverless');
require('dotenv').config();

const sql = neon(process.env.DATABASE_URL);

async function fixAttendanceTimes() {
  console.log('🔄 Démarrage de la correction des horaires...');
  
  try {
    // Récupérer tous les enregistrements de présence avec des horaires
    const attendanceRecords = await sql`
      SELECT id, employee_id, date, arrival_time, departure_time, hours_worked
      FROM employee_attendance
      WHERE is_present = true 
      AND arrival_time IS NOT NULL 
      AND departure_time IS NOT NULL
      ORDER BY date DESC
    `;
    
    console.log(`📊 ${attendanceRecords.length} enregistrements trouvés à corriger`);
    
    let correctedCount = 0;
    
    for (const record of attendanceRecords) {
      try {
        // Convertir les heures en objets Date
        const arrivalTime = new Date(record.arrival_time);
        const departureTime = new Date(record.departure_time);
        
        // Soustraire 5 heures
        const newArrivalTime = new Date(arrivalTime.getTime() - (5 * 60 * 60 * 1000));
        const newDepartureTime = new Date(departureTime.getTime() - (5 * 60 * 60 * 1000));
        
        // Calculer les nouvelles heures travaillées
        const diffMs = newDepartureTime.getTime() - newArrivalTime.getTime();
        const newHoursWorked = diffMs / (1000 * 60 * 60);
        
        // Vérifier si c'est une journée complète (12h ou plus)
        const isFullDay = newHoursWorked >= 12;
        
        // Mettre à jour l'enregistrement
        await sql`
          UPDATE employee_attendance 
          SET 
            arrival_time = ${newArrivalTime.toISOString()},
            departure_time = ${newDepartureTime.toISOString()},
            hours_worked = ${newHoursWorked},
            is_full_day = ${isFullDay},
            updated_at = ${new Date().toISOString()}
          WHERE id = ${record.id}
        `;
        
        correctedCount++;
        
        console.log(`✅ ID ${record.id}: ${arrivalTime.getHours()}:${arrivalTime.getMinutes().toString().padStart(2, '0')} → ${newArrivalTime.getHours()}:${newArrivalTime.getMinutes().toString().padStart(2, '0')}`);
        
      } catch (error) {
        console.error(`❌ Erreur lors de la correction de l'enregistrement ${record.id}:`, error);
      }
    }
    
    console.log(`\n🎉 Correction terminée ! ${correctedCount} enregistrements corrigés sur ${attendanceRecords.length}`);
    
  } catch (error) {
    console.error('❌ Erreur générale:', error);
  }
}

// Exécuter la correction
fixAttendanceTimes()
  .then(() => {
    console.log('✅ Script terminé avec succès');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Erreur fatale:', error);
    process.exit(1);
  });