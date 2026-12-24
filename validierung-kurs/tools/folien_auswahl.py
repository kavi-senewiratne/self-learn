"""Auswahl der Folien pro Kapitel: Foliennummer -> (Anker im Kapiteltext, Bildunterschrift, Bildnachweis laut Folie).

Eine Quelle für tools/render_folien.py (rendert) und build_syflo.py (bettet ein).
Nur Folien mit Diagrammen oder Kernaussagen, keine Organisationsfolien, keine Fotos von Personen.
"""

DECKS = {
    "01": {
        "dir": "01-introduction",
        "title": "Lecture 01 „Introduction“",
        "slides": {
            18: dict(cap="Die vier Arten von Information, die ein Validierungsalgorithmus liefern kann: Fehleranalyse, formale Garantien, Erklärungen und Laufzeitabsicherung."),
            35: dict(cap="Die drei Ursachen des Alignment-Problems: unvollkommenes Ziel, unvollkommenes Modell, unvollkommene Optimierung."),
            43: dict(cap="Unvollkommene Optimierung: Die Belohnung +1 liegt in einer Ecke des Gitters. Ein Lernverfahren, das sie beim Erkunden nie findet, lernt die gewünschte Policy nicht."),
            81: dict(cap="Ein Rollout kettet Sensor, Agent und Umgebung über mehrere Zeitschritte aneinander; die Funktion step macht einen Schritt."),
            84: dict(cap="Die Funktion rollout und ihr Ergebnis: der Winkel des Pendels über 20 Schritte (2 Sekunden), die roten Zonen sind der verbotene Bereich."),
            88: dict(cap="Von der Anforderung in Alltagssprache „nicht umkippen“ über eine formale Spezifikationssprache zur Formel □(|θ| < π/4)."),
            91: dict(cap="Die Landkarte der Algorithmen: Fehleranalyse (Kapitel 4 bis 7, Projekte 1 und 2), formale Methoden (Kapitel 8 bis 10, Projekt 3) und „anderes Nützliches“ (Kapitel 11 und 12)."),
            97: dict(cap="Erreichbarkeit über mehrere Schritte beim Pendel mit beschränktem Sensorrauschen: Die Mengen verformen sich, berühren aber die rote Zone nicht."),
            98: dict(cap="Nichtlineare Erreichbarkeit: Ein neuronales Netz ist nur eine große Formel aus Summen und max(·, 0), also lässt sich auch seine Ausgabemenge berechnen."),
            100: dict(cap="„Anderes Nützliches“: Erklärbarkeit (Kapitel 11) und Laufzeitüberwachung (Kapitel 12), mit mechanistischer Interpretierbarkeit als aktuellem Thema.", credit="MIT Technology Review, Jan 2026, und Waymo Blog, Feb 2026"),
        },
    },
    "02": {
        "dir": "02-system-modeling",
        "title": "Lecture 02/03 „System Modeling“",
        "slides": {
            9: dict(cap="Modelle verschieden komplex: zwei lineare Gleichungen für Höhe und Steigrate links, der Flugsimulator X-Plane rechts. Gesucht ist das Modell, das gerade komplex genug ist."),
            12: dict(cap="White Box, Gray Box, Black Box: Man sieht alle Gleichungen, einen Teil davon oder nur Ein- und Ausgaben."),
            14: dict(cap="Die drei Herausforderungen beim Modellbau: alle Szenarien erfassen, Daten oder Expertenwissen beschaffen, Ziel und Optimierer wählen."),
            18: dict(cap="Diskrete und kontinuierliche Verteilungen: Wahrscheinlichkeitsfunktion P(x) mit Summe 1, Dichtefunktion p(x) mit Integral 1."),
            30: dict(cap="Die Dichte nach der Transformation x = z^(1/3): p_X(x) = N(x³ | 0, 1)·3x², berechnet mit dem Variablenwechsel, deckt sich mit dem Histogramm der transformierten Stichproben."),
            31: dict(cap="Generative Modelle: Auch ohne Umkehrbarkeit lassen sich Stichproben transformieren, nur die Dichte ist dann nicht berechenbar."),
            34: dict(cap="Gemeinsame Verteilungen: diskret als Tabelle, kontinuierlich als mehrdimensionale Gaußverteilung mit Mittelwertvektor und Kovarianzmatrix."),
            40: dict(cap="Alle drei Teilmodelle des Systems sind bedingte Verteilungen: π(a | o), T(s′ | s, a) und O(o | s)."),
            45: dict(cap="Herleitung der Maximum-Likelihood-Schätzung: unabhängige Daten machen die Likelihood zum Produkt, der Logarithmus daraus eine Summe."),
            51: dict(cap="Die Lieblingsherleitung der Dozentin: Maximum Likelihood für eine bedingte Gaußverteilung mit fester Varianz ergibt das Ziel der kleinsten Quadrate."),
            67: dict(cap="Bayesianische Parameterschätzung: Posterior = Likelihood mal Prior, geteilt durch die Summe über alle θ."),
            69: dict(cap="Der Nenner ist meist nicht analytisch berechenbar, aber probabilistische Programmierung zieht Stichproben aus der Posterior allein aus dem Zähler (Buch-Algorithmus mit Turing.jl)."),
            74: dict(cap="Das Frisbee-Experiment: Binomial-Likelihood, Beta-Prior und wieder eine Beta-Posterior mit den Zählungen n und m, der konjugierte Prior."),
            79: dict(cap="Erwartungswert oder MAP: Bei einer mehrgipfligen Posterior liegt der Erwartungswert im Tal; die MAP-Schätzung nimmt den Modus."),
            83: dict(cap="Generalisierung: Ein Modell, das alle Trainingspunkte trifft, versagt bei neuen; Abhilfe sind ein zurückgehaltener Validierungssatz oder Kreuzvalidierung."),
            98: dict(cap="Vier visuelle Diagnosen zum Modellvergleich: Dichte, Verteilungsfunktion, Q-Q-Diagramm und Kalibrierungsdiagramm, jeweils für einen guten und einen schlechten Fit."),
            105: dict(cap="Mehrere Merkmale: Randverteilungen können täuschen; ein kombiniertes Merkmal oder eine mehrdimensionale KL-Divergenz zeigt den Unterschied."),
            106: dict(cap="Bedingte Verteilungen prüft man fachweise: Den Bereich von x in Fächer teilen und in jedem Fach Diagramme und Kennzahlen rechnen."),
            109: dict(cap="Expertentest: Paare aus echtem und simuliertem Rollout; kann die Fachperson sie nicht unterscheiden, besteht das Modell."),
        },
    },

    # Kapitel 3 bis 12 (2026-12-15): Die Seiten betten ihre Folien selbst als <figure class="slide"> ein
    # (Bild aus bilder/folien/kapitel-NN/, Bildunterschrift im HTML); hier stehen nur Deck-Ordner und Titel
    # für tools/render_folien.py (Aufruf mit expliziten Foliennummern). Kapitel 11 hat kein Deck im Klon.
    "03": {"dir": "04-property-specification", "title": "Lecture 04/05 „Property Specification“", "slides": {}},
    "04": {"dir": "05-falsification-optimization", "title": "Lecture 06 „Falsification through Optimization“", "slides": {}},
    "05": {"dir": "06-falsification-planning", "title": "Lecture 07 „Falsification through Planning“", "slides": {}},
    "06": {"dir": "09-failure-distribution", "title": "Lecture 08 „Failure Distribution“", "slides": {}},
    "07": {"dir": "10-failure-probability", "title": "Lecture 09/10 „Failure Probability“", "slides": {}},
    "08": {"dir": "13-linear-reachability", "title": "Lecture 11 „Reachability for Linear Systems“", "slides": {}},
    "09": {"dir": "14-nonlinear-reachability", "title": "Lecture 12 „Reachability for Nonlinear Systems“", "slides": {}},
    "10": {"dir": "16-discrete-reachability", "title": "Lecture 13 „Discrete Reachability“", "slides": {}},
    "12": {"dir": "18-runtime-monitoring", "title": "Lecture 16 „Runtime Monitoring“", "slides": {}},
}
