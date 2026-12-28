// Shared, offline queries. Pass the connection from useSQLiteContext().
// getCrags returns each rock with its route count and grade distribution.
export async function getCrags(db) {
  // Read the local database, not the network. A route count is included per crag.
  const result = await db.getAllAsync(`
    SELECT rock.id, rock.name, rock.height, rock.orientation, rock.banned, rock.preview_image,
           rock.child_friendly, rock.sunny, rock.rain, rock.train, rock.bike,
           COUNT(routes.id) AS route_count
    FROM rock LEFT JOIN routes ON routes.rock_id = rock.id
    GROUP BY rock.id ORDER BY rock.nr, rock.name
  `);
  // Match the website's UIAA grade buckets; projects are shown last.
  const gradeRows = await db.getAllAsync(`
    SELECT rock_id, CASE
      WHEN grade_no IS NULL OR grade_no = 0 THEN 'project'
      WHEN grade_no < 5 THEN NULL
      WHEN grade_no <= 7 THEN '3'
      WHEN grade_no <= 10 THEN '4'
      WHEN grade_no <= 14 THEN '5'
      WHEN grade_no <= 21 THEN '6'
      WHEN grade_no <= 27 THEN '7'
      WHEN grade_no <= 35 THEN '8'
      WHEN grade_no <= 43 THEN '9'
      WHEN grade_no <= 51 THEN '10'
      ELSE '11'
    END AS bucket, COUNT(*) AS count
    FROM routes GROUP BY rock_id, bucket
  `);
  const byRock = new Map();
  for (const row of gradeRows) {
    if (row.bucket == null) continue;
    const distribution = byRock.get(row.rock_id) || [];
    distribution.push({ bucket: row.bucket, count: row.count });
    byRock.set(row.rock_id, distribution);
  }
  for (const distribution of byRock.values()) {
    distribution.sort((a, b) => a.bucket === 'project' ? 1 : b.bucket === 'project' ? -1 : Number(a.bucket) - Number(b.bucket));
  }
  return result.map((crag) => ({ ...crag, distribution: byRock.get(crag.id) || [] }));
}

export async function getRockDetails(db, rockId) {
  const rock = await db.getFirstAsync('SELECT * FROM rock WHERE id = ?', [rockId]);
  if (!rock) throw new Error('Fels nicht gefunden');
  const [translation, topos, routes, photos, videos] = await Promise.all([
    db.getFirstAsync("SELECT * FROM rock_translation WHERE rock_id = ? AND locale = 'de'", [rockId]),
    db.getAllAsync('SELECT * FROM topo WHERE rocks_id = ? ORDER BY number, id', [rockId]),
    db.getAllAsync('SELECT * FROM routes WHERE rock_id = ? ORDER BY topo_id, nr, id', [rockId]),
    db.getAllAsync("SELECT * FROM photos WHERE status = 'approved' AND (belongs_to_rock_id = ? OR belongs_to_route_id IN (SELECT id FROM routes WHERE rock_id = ?)) ORDER BY id", [rockId, rockId]),
    db.getAllAsync('SELECT * FROM videos WHERE video_rocks_id = ? OR video_routes_id IN (SELECT id FROM routes WHERE rock_id = ?) ORDER BY id', [rockId, rockId]),
  ]);
  return { rock, translation, topos, routes, photos, videos };
}

export async function getClimbingConcept(db, areaId = 1) {
  const area = await db.getFirstAsync('SELECT kletterkonzeption FROM area WHERE id = ?', [areaId]);
  return area?.kletterkonzeption || 'Keine Informationen verfügbar.';
}

export async function getTopRoutes(db) {
  return db.getAllAsync(`
    SELECT routes.id, routes.name, routes.grade, routes.first_ascent, rock.name AS rock_name
    FROM routes JOIN rock ON rock.id = routes.rock_id
    WHERE routes.grade_no IS NOT NULL AND routes.grade_no > 0
    ORDER BY routes.grade_no DESC, routes.name COLLATE NOCASE ASC LIMIT 100
  `);
}
