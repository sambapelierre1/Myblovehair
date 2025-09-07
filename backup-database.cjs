const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');

// Configuration de la base de données
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: false
});

async function backupDatabase() {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupDir = './database-backups';
  
  // Créer le dossier de sauvegarde s'il n'existe pas
  if (!fs.existsSync(backupDir)) {
    fs.mkdirSync(backupDir, { recursive: true });
  }

  const backupFile = path.join(backupDir, `backup-${timestamp}.sql`);
  let backupContent = `-- Sauvegarde de la base de données My B-love Hair\n-- Date: ${new Date().toLocaleString('fr-FR')}\n\n`;

  try {
    console.log('🔄 Début de la sauvegarde de la base de données...');
    
    // Liste des tables à sauvegarder
    const tablesQuery = `
      SELECT tablename 
      FROM pg_tables 
      WHERE schemaname = 'public' 
      ORDER BY tablename;
    `;
    
    const tablesResult = await pool.query(tablesQuery);
    const tables = tablesResult.rows.map(row => row.tablename);
    
    console.log(`📋 Tables trouvées: ${tables.join(', ')}`);
    
    for (const table of tables) {
      console.log(`📤 Sauvegarde de la table: ${table}`);
      
      // Obtenir la structure de la table
      const schemaQuery = `
        SELECT column_name, data_type, is_nullable, column_default
        FROM information_schema.columns
        WHERE table_name = $1 AND table_schema = 'public'
        ORDER BY ordinal_position;
      `;
      
      const schemaResult = await pool.query(schemaQuery, [table]);
      
      backupContent += `\n-- Table: ${table}\n`;
      backupContent += `-- Structure de la table ${table}\n`;
      
      // Ajouter les données de la table
      const dataQuery = `SELECT * FROM "${table}"`;
      const dataResult = await pool.query(dataQuery);
      
      if (dataResult.rows.length > 0) {
        backupContent += `-- Données de la table ${table} (${dataResult.rows.length} enregistrements)\n`;
        
        // Créer les instructions INSERT
        const columns = schemaResult.rows.map(col => col.column_name);
        const columnsList = columns.map(col => `"${col}"`).join(', ');
        
        for (const row of dataResult.rows) {
          const values = columns.map(col => {
            const value = row[col];
            if (value === null) return 'NULL';
            if (typeof value === 'string') {
              return `'${value.replace(/'/g, "''")}'`;
            }
            if (typeof value === 'boolean') return value.toString();
            if (value instanceof Date) return `'${value.toISOString()}'`;
            if (typeof value === 'object') return `'${JSON.stringify(value).replace(/'/g, "''")}'`;
            return value.toString();
          }).join(', ');
          
          backupContent += `INSERT INTO "${table}" (${columnsList}) VALUES (${values});\n`;
        }
      } else {
        backupContent += `-- Aucune donnée dans la table ${table}\n`;
      }
      
      backupContent += '\n';
    }
    
    // Écrire le fichier de sauvegarde
    fs.writeFileSync(backupFile, backupContent, 'utf8');
    
    console.log(`✅ Sauvegarde terminée avec succès !`);
    console.log(`📁 Fichier de sauvegarde: ${backupFile}`);
    console.log(`📊 Taille du fichier: ${(fs.statSync(backupFile).size / 1024).toFixed(2)} KB`);
    
    // Statistiques de la sauvegarde
    console.log('\n📈 Statistiques de la sauvegarde:');
    for (const table of tables) {
      const countQuery = `SELECT COUNT(*) as count FROM "${table}"`;
      try {
        const countResult = await pool.query(countQuery);
        console.log(`   ${table}: ${countResult.rows[0].count} enregistrements`);
      } catch (error) {
        console.log(`   ${table}: Erreur lors du comptage`);
      }
    }
    
  } catch (error) {
    console.error('❌ Erreur lors de la sauvegarde:', error.message);
  } finally {
    await pool.end();
  }
}

// Fonction de restauration
async function restoreDatabase(backupFile) {
  try {
    console.log(`🔄 Restauration depuis: ${backupFile}`);
    
    if (!fs.existsSync(backupFile)) {
      throw new Error(`Le fichier de sauvegarde n'existe pas: ${backupFile}`);
    }
    
    const backupContent = fs.readFileSync(backupFile, 'utf8');
    const statements = backupContent
      .split('\n')
      .filter(line => line.trim() && !line.startsWith('--'))
      .join('\n')
      .split(';')
      .filter(statement => statement.trim());
    
    console.log(`📝 ${statements.length} instructions SQL à exécuter`);
    
    for (let i = 0; i < statements.length; i++) {
      const statement = statements[i].trim();
      if (statement) {
        console.log(`⚡ Exécution ${i + 1}/${statements.length}`);
        await pool.query(statement);
      }
    }
    
    console.log('✅ Restauration terminée avec succès !');
    
  } catch (error) {
    console.error('❌ Erreur lors de la restauration:', error.message);
  } finally {
    await pool.end();
  }
}

// Script principal
async function main() {
  const args = process.argv.slice(2);
  const command = args[0];
  
  if (command === 'backup') {
    await backupDatabase();
  } else if (command === 'restore') {
    const backupFile = args[1];
    if (!backupFile) {
      console.error('❌ Veuillez spécifier le fichier de sauvegarde à restaurer');
      console.log('Usage: node backup-database.cjs restore <fichier-de-sauvegarde>');
      return;
    }
    await restoreDatabase(backupFile);
  } else {
    console.log('📋 Utilisation:');
    console.log('  Sauvegarde: node backup-database.cjs backup');
    console.log('  Restauration: node backup-database.cjs restore <fichier-de-sauvegarde>');
  }
}

main().catch(console.error);