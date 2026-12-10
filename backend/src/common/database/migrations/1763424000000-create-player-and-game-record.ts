import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * 建立 player / game_record 两张表。
 *
 * DDL 与 docs/database.md 逐字对齐：表结构是评审过的契约，
 * 因此用显式 SQL 而非 schema builder，避免索引名、字符集、ON UPDATE 等细节被推断改写。
 */
export class CreatePlayerAndGameRecord1763424000000 implements MigrationInterface {
  name = 'CreatePlayerAndGameRecord1763424000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE \`player\` (
        \`id\` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
        \`nickname\` VARCHAR(32) NOT NULL,
        \`created_at\` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        \`updated_at\` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (\`id\`),
        UNIQUE KEY \`uk_player_nickname\` (\`nickname\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await queryRunner.query(`
      CREATE TABLE \`game_record\` (
        \`id\` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
        \`player_id\` BIGINT UNSIGNED NOT NULL,
        \`game_id\` VARCHAR(32) NOT NULL,
        \`result\` ENUM('win','lose','draw','aborted') NOT NULL,
        \`detail\` JSON NULL,
        \`duration_ms\` INT UNSIGNED NULL,
        \`created_at\` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (\`id\`),
        KEY \`idx_game_record_player_game_time\` (\`player_id\`, \`game_id\`, \`created_at\`),
        KEY \`idx_game_record_created_at\` (\`created_at\`),
        CONSTRAINT \`fk_game_record_player\` FOREIGN KEY (\`player_id\`) REFERENCES \`player\` (\`id\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    // 单机模式的本机玩家占位记录；nickname 唯一索引保证重复执行无副作用
    await queryRunner.query(`INSERT IGNORE INTO \`player\` (\`nickname\`) VALUES ('本机玩家')`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // 外键依赖，先删子表
    await queryRunner.query('DROP TABLE IF EXISTS `game_record`');
    await queryRunner.query('DROP TABLE IF EXISTS `player`');
  }
}
