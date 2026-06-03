CREATE DATABASE `roundvision` /*!40100 DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci */;


CREATE TABLE `estatisticas_jogadores` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `partida_id` int(11) NOT NULL,
  `steamid` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `jogador` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `nome_steam` varchar(150) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `avatar_url` text COLLATE utf8mb4_unicode_ci,
  `perfil_url` text COLLATE utf8mb4_unicode_ci,
  `time_inicial` varchar(10) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `kills` int(11) DEFAULT '0',
  `deaths` int(11) DEFAULT '0',
  `assists` int(11) DEFAULT '0',
  `diff_kd` int(11) DEFAULT '0',
  `kd` decimal(10,2) DEFAULT NULL,
  `hs` int(11) DEFAULT '0',
  `hs_percent` decimal(10,2) DEFAULT NULL,
  `damage` int(11) DEFAULT '0',
  `adr` decimal(10,2) DEFAULT NULL,
  `shots` int(11) DEFAULT '0',
  `aproveitamento_percent` decimal(10,2) DEFAULT '0.00',
  `rating` decimal(10,2) DEFAULT NULL,
  `criado_em` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `partida_id` (`partida_id`),
  CONSTRAINT `estatisticas_jogadores_ibfk_1` FOREIGN KEY (`partida_id`) REFERENCES `partidas` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=401 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


CREATE TABLE `highlights_partida` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `partida_id` int(11) NOT NULL,
  `round_num` int(11) DEFAULT NULL,
  `tick_inicio` int(11) DEFAULT NULL,
  `tick_fim` int(11) DEFAULT NULL,
  `killer_steamid` varchar(32) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `killer_nome` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `arma` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `tipo_highlight` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `kills` int(11) DEFAULT '1',
  `headshots` int(11) DEFAULT '0',
  `pontos` int(11) DEFAULT '0',
  `criado_em` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


CREATE TABLE `partidas` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `demo_nome` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `demo_caminho` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `json_caminho` text COLLATE utf8mb4_unicode_ci,
  `mapa` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `rounds_validos` int(11) DEFAULT NULL,
  `ct_inicial_score` int(11) DEFAULT NULL,
  `tr_inicial_score` int(11) DEFAULT NULL,
  `mvp_steamid` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `mvp_nome` varchar(150) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `mvp_rating` decimal(10,2) DEFAULT NULL,
  `criado_em` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=41 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
