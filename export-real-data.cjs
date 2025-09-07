const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');

// Configuration de la base de données
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: false
});

async function exportRealData() {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupDir = './database-exports';
  
  if (!fs.existsSync(backupDir)) {
    fs.mkdirSync(backupDir, { recursive: true });
  }

  const backupFile = path.join(backupDir, `real-data-backup-${timestamp}.sql`);
  
  console.log('🚀 Export des données réelles My B-love Hair');
  console.log('===========================================');
  console.log(`📅 Date: ${new Date().toLocaleString('fr-FR')}`);
  console.log(`📁 Fichier: ${backupFile}`);

  let sqlContent = `-- =====================================================
-- SAUVEGARDE DONNÉES RÉELLES MY B-LOVE HAIR
-- Date: ${new Date().toLocaleString('fr-FR')}
-- Base: PostgreSQL (Neon)
-- =====================================================

SET session_replication_role = replica;
SET client_encoding = 'UTF8';

`;

  try {
    // Liste des tables dans l'ordre des dépendances
    const tables = [
      'users',
      'clients', 
      'services',
      'products',
      'expense_categories',
      'suppliers',
      'appointments',
      'sales',
      'expenses',
      'attendance',
      'salary_payments',
      'gallery'
    ];

    console.log('\n📋 Tables à exporter:');
    
    for (const tableName of tables) {
      try {
        console.log(`\n🔍 Analyse de la table: ${tableName}`);
        
        // Vérifier si la table existe
        const tableExistsQuery = `
          SELECT EXISTS (
            SELECT FROM information_schema.tables 
            WHERE table_schema = 'public' 
            AND table_name = $1
          );
        `;
        
        const tableExists = await pool.query(tableExistsQuery, [tableName]);
        
        if (!tableExists.rows[0].exists) {
          console.log(`   ⚠️  Table ${tableName} n'existe pas - ignorée`);
          continue;
        }

        // Obtenir la structure de la table
        const columnsQuery = `
          SELECT 
            column_name,
            data_type,
            is_nullable,
            column_default,
            character_maximum_length
          FROM information_schema.columns
          WHERE table_name = $1 AND table_schema = 'public'
          ORDER BY ordinal_position;
        `;
        
        const columnsResult = await pool.query(columnsQuery, [tableName]);
        const columns = columnsResult.rows;
        
        // Obtenir les données
        const dataQuery = `SELECT * FROM "${tableName}" ORDER BY id`;
        const dataResult = await pool.query(dataQuery);
        
        console.log(`   📊 ${dataResult.rows.length} enregistrements trouvés`);
        
        sqlContent += `\n-- =====================================================\n`;
        sqlContent += `-- TABLE: ${tableName.toUpperCase()}\n`;
        sqlContent += `-- Enregistrements: ${dataResult.rows.length}\n`;
        sqlContent += `-- =====================================================\n\n`;
        
        if (dataResult.rows.length > 0) {
          // Générer les INSERT statements
          const columnNames = columns.map(col => `"${col.column_name}"`).join(', ');
          
          sqlContent += `-- Données de la table ${tableName}\n`;
          
          for (const row of dataResult.rows) {
            const values = columns.map(col => {
              const value = row[col.column_name];
              
              if (value === null) {
                return 'NULL';
              }
              
              if (typeof value === 'string') {
                // Échapper les apostrophes
                const escaped = value.replace(/'/g, "''").replace(/\\/g, '\\\\');
                return `'${escaped}'`;
              }
              
              if (typeof value === 'boolean') {
                return value ? 'true' : 'false';
              }
              
              if (value instanceof Date) {
                return `'${value.toISOString()}'`;
              }
              
              if (typeof value === 'object') {
                // Pour JSONB et autres objets
                const escaped = JSON.stringify(value).replace(/'/g, "''");
                return `'${escaped}'`;
              }
              
              if (typeof value === 'number') {
                return value.toString();
              }
              
              return `'${value.toString()}'`;
            }).join(', ');
            
            sqlContent += `INSERT INTO "${tableName}" (${columnNames}) VALUES (${values});\n`;
          }
          
          sqlContent += '\n';
          
          // Afficher un aperçu des données
          if (dataResult.rows.length > 0) {
            console.log(`   📝 Aperçu des données:`);
            const firstRow = dataResult.rows[0];
            const keys = Object.keys(firstRow).slice(0, 3);
            for (const key of keys) {
              const value = firstRow[key];
              const displayValue = typeof value === 'string' && value.length > 50 
                ? value.substring(0, 50) + '...' 
                : value;
              console.log(`      ${key}: ${displayValue}`);
            }
          }
        } else {
          sqlContent += `-- Aucune donnée dans la table ${tableName}\n\n`;
        }
        
      } catch (tableError) {
        console.log(`   ❌ Erreur avec la table ${tableName}: ${tableError.message}`);
        sqlContent += `-- Erreur lors de l'export de ${tableName}: ${tableError.message}\n\n`;
      }
    }

    // Ajouter les informations de fin
    sqlContent += `-- =====================================================\n`;
    sqlContent += `-- FIN DE LA SAUVEGARDE\n`;
    sqlContent += `-- =====================================================\n\n`;
    sqlContent += `SET session_replication_role = DEFAULT;\n`;
    sqlContent += `COMMIT;\n\n`;
    sqlContent += `-- Instructions de restauration:\n`;
    sqlContent += `-- 1. Créer une nouvelle base: CREATE DATABASE my_b_love_restored;\n`;
    sqlContent += `-- 2. Restaurer: psql my_b_love_restored < ${path.basename(backupFile)}\n`;

    // Écrire le fichier
    fs.writeFileSync(backupFile, sqlContent, 'utf8');
    const stats = fs.statSync(backupFile);
    
    console.log('\n✅ Export terminé avec succès !');
    console.log(`📁 Fichier: ${backupFile}`);
    console.log(`📊 Taille: ${(stats.size / 1024).toFixed(2)} KB`);
    
    // Créer un rapport de sauvegarde
    const reportFile = path.join(backupDir, `export-report-${timestamp}.md`);
    const reportContent = `# Rapport d'export My B-love Hair

## Informations générales
- **Date d'export**: ${new Date().toLocaleString('fr-FR')}
- **Fichier de sauvegarde**: \`${path.basename(backupFile)}\`
- **Taille**: ${(stats.size / 1024).toFixed(2)} KB

## Statistiques par table
${await generateTableStats(tables)}

## Instructions de restauration

### Restauration complète
\`\`\`bash
# Créer une nouvelle base
createdb my_b_love_restored

# Restaurer les données
psql my_b_love_restored < ${path.basename(backupFile)}
\`\`\`

### Vérification post-restauration
\`\`\`sql
-- Vérifier le nombre d'enregistrements
SELECT 'users' as table_name, COUNT(*) as records FROM users
UNION ALL
SELECT 'clients', COUNT(*) FROM clients
UNION ALL  
SELECT 'sales', COUNT(*) FROM sales
UNION ALL
SELECT 'appointments', COUNT(*) FROM appointments;
\`\`\`

## Notes importantes
- Cette sauvegarde contient toutes vos données réelles
- Conservez ce fichier en lieu sûr
- Testez la restauration sur une base de test avant production
`;

    fs.writeFileSync(reportFile, reportContent);
    console.log(`📋 Rapport: ${reportFile}`);
    
    return { backupFile, reportFile, size: stats.size };

  } catch (error) {
    console.error('❌ Erreur lors de l\'export:', error.message);
    throw error;
  } finally {
    await pool.end();
  }
}

async function generateTableStats(tables) {
  let stats = '';
  for (const table of tables) {
    try {
      const result = await pool.query(`SELECT COUNT(*) as count FROM "${table}"`);
      const count = result.rows[0].count;
      stats += `- **${table}**: ${count} enregistrements\n`;
    } catch (error) {
      stats += `- **${table}**: Erreur de comptage\n`;
    }
  }
  return stats;
}

// Exécuter l'export
exportRealData()
  .then(result => {
    console.log('\n🎉 Export des données réelles terminé !');
    console.log(`📁 Sauvegarde: ${result.backupFile}`);
    console.log(`📋 Rapport: ${result.reportFile}`);
    console.log(`📊 Taille totale: ${(result.size / 1024).toFixed(2)} KB`);
  })
  .catch(error => {
    console.error('\n💥 Erreur fatale:', error.message);
    process.exit(1);
  });