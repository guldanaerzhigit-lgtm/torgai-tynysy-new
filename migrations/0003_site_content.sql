CREATE TABLE IF NOT EXISTS site_content (
 page_key TEXT NOT NULL,
 content_key TEXT NOT NULL,
 content_value TEXT NOT NULL DEFAULT '',
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY(page_key, content_key)
);
INSERT OR IGNORE INTO site_content(page_key,content_key,content_value) VALUES
('about','director_name','Аты-жөні'),
('about','director_photo',''),
('about','editor_name','Аты-жөні'),
('about','editor_photo',''),
('about','history','«Торғай тынысы» газетінің тарихы туралы мәлімет редакцияның ресми деректері негізінде енгізіледі.');
