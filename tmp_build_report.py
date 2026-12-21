from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.units import cm
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, KeepTogether, PageBreak, Flowable
from reportlab.pdfgen import canvas as pdfcanvas
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfbase import pdfmetrics
from reportlab.lib.colors import HexColor
from xml.sax.saxutils import escape
from pathlib import Path

out=Path('output/pdf/evaluacion_HDU-007_2026-12-21.pdf')
styles=getSampleStyleSheet()
styles.add(ParagraphStyle(name='Title2',parent=styles['Title'],fontName='Helvetica-Bold',fontSize=19,leading=23,textColor=HexColor('#17365D'),spaceAfter=10))
styles.add(ParagraphStyle(name='H1x',parent=styles['Heading1'],fontSize=14,leading=17,textColor=HexColor('#17365D'),spaceBefore=10,spaceAfter=6,keepWithNext=True))
styles.add(ParagraphStyle(name='H2x',parent=styles['Heading2'],fontSize=11,leading=14,textColor=HexColor('#24527A'),spaceBefore=7,spaceAfter=3,keepWithNext=True))
styles.add(ParagraphStyle(name='Bodyx',parent=styles['BodyText'],fontSize=9,leading=12,spaceAfter=5))
styles.add(ParagraphStyle(name='Smallx',parent=styles['BodyText'],fontSize=7.5,leading=9))
styles.add(ParagraphStyle(name='Cellx',parent=styles['BodyText'],fontSize=7.4,leading=9))
P=lambda s,st='Bodyx': Paragraph(s,styles[st])
styles.add(ParagraphStyle(name='HeaderCell',parent=styles['Cellx'],textColor=colors.white,fontName='Helvetica-Bold'))
class Marker(Flowable):
    def __init__(self,label,color):
        super().__init__(); self.label=label; self.color=color; self.width=70; self.height=12
    def draw(self):
        self.canv.setFillColor(self.color); self.canv.circle(5,7,3.2,stroke=0,fill=1)
        self.canv.setFillColor(HexColor('#17212B')); self.canv.setFont('Helvetica',7.2); self.canv.drawString(12,4,self.label)
story=[]
story += [P('Evaluación de HDU-007', 'Title2'),P('<b>HDU-007 — Pagar la próxima cuota de un crédito hipotecario</b>'),P('<b>Resultado:</b> No lista'),P('<b>Fecha:</b> 21-12-2026 &nbsp;&nbsp; <b>Versión:</b> 1.0'),P('<b>Segmento:</b> Personas &nbsp;&nbsp; <b>Canal:</b> Banca Personas, portal web responsivo'),P('Resumen ejecutivo','H1x'),P('La historia expresa con claridad el objetivo, el cliente titular y el alcance del pago total de la próxima cuota no vencida. Incluye controles de titularidad, elegibilidad de cuenta, desafío reforzado, idempotencia y escenarios alternos. Sin embargo, no se adjuntan contratos API aprobados para verificar rutas, payloads y códigos; el escenario 07 no asigna inequívocamente las respuestas a cada condición; y faltan referencias para el mecanismo de seguridad y la medición operativa. Estas preguntas afectan seguridad y verificabilidad, por lo que la HDU no está lista. Adjuntar contratos y política del desafío, aclarar mapeos y completar el plan de rendimiento antes de desarrollo.')]
rows=[[P('<b>Estado</b>','HeaderCell'),P('<b>Indicador</b>','HeaderCell'),P('<b>Evaluación</b>','HeaderCell'),P('<b>Evidencia / acción</b>','HeaderCell')]]
items=[
('🟢 Cumple','Valor y objetivo de negocio','Necesidad y beneficio son claros.','“pagar la próxima cuota… Para mantener al día el pago de mi crédito” (sección 2).'),
('🟢 Cumple','Usuario, segmento, canal y alcance','Actor, portal y exclusiones definidos.','Metadatos y sección 1.1; confirmar selección si posee varios créditos.'),
('🟡 Parcial','Reglas, permisos y dependencias','Reglas y sistemas autoritativos explícitos; faltan contratos/política que sustenten decisiones.','Sección 3, reglas 1, 5 y 6; adjuntar contratos y política del desafío.'),
('🟡 Parcial','Criterios verificables','BDD observable, pero rutas, esquemas y códigos no se pueden validar contra contratos adjuntos.','Escenarios 01/03; referenciar contratos versionados.'),
('🟡 Parcial','Alternos, estados y errores','Cobertura amplia; escenario 07 asocia de forma ambigua sesión, titularidad y desafío a HTTP 401/403.','Escenarios 02, 04–08; separar casos o documentar mapeo condición-respuesta-UI.'),
('🟡 Parcial','Viabilidad técnica y contratos','Responsabilidades y rutas generales claras; faltan contratos y compatibilidad de versiones.','Escenarios 01/03; adjuntar contratos BFF y servicios.'),
('🟡 Parcial','Seguridad e información','Titularidad, servidor, enmascaramiento y logs tratados; desafío y manejo de challengeToken sin política/contrato.','Reglas 1, 5, 7–8 y escenario 07; referenciar mecanismo aprobado y manejo del token.'),
('🟡 Parcial','Operación, rendimiento y resiliencia','Idempotencia, correlación, carga y timeout definidos en parte; consulta post-timeout y condiciones de medición faltan.','Reglas 6, 8–9 y escenarios 06, 08–09; indicar endpoint de estado y entorno/método de prueba.')]
for row in items:
    label='Cumple' if 'Cumple' in row[0] else 'Parcial'
    color=HexColor('#2E7D32') if label=='Cumple' else HexColor('#B77900')
    rows.append([Marker(label,color),P(row[1],'Cellx'),P(row[2],'Cellx'),P(row[3],'Cellx')])
t=Table(rows,colWidths=[2.1*cm,3.2*cm,5.1*cm,6.6*cm],repeatRows=1, hAlign='LEFT')
t.setStyle(TableStyle([('BACKGROUND',(0,0),(-1,0),HexColor('#17365D')),('TEXTCOLOR',(0,0),(-1,0),colors.white),('VALIGN',(0,0),(-1,-1),'TOP'),('GRID',(0,0),(-1,-1),.35,HexColor('#B7C9D6')),('ROWBACKGROUNDS',(0,1),(-1,-1),[colors.white,HexColor('#F3F6F9')]),('LEFTPADDING',(0,0),(-1,-1),5),('RIGHTPADDING',(0,0),(-1,-1),5),('TOPPADDING',(0,0),(-1,-1),4),('BOTTOMPADDING',(0,0),(-1,-1),4)]))
story += [P('Indicadores','H1x'),t,P('Bloqueos','H1x'),P('<b>[Alta] Contratos API ausentes.</b> No es posible verificar contratos de BFF/servicios, payloads, códigos y compatibilidad. <b>Acción:</b> enlazar contratos aprobados/versionados.'),P('<b>[Alta] Desafío de seguridad sin política referenciada y escenario 07 ambiguo.</b> QA no puede verificar autorización y rechazo de forma inequívoca. <b>Acción:</b> referenciar el mecanismo aprobado, definir protección del challengeToken y mapear condición, código HTTP/funcional y acción de frontend.'),P('<b>[Media] Resultado incierto por timeout y prueba de rendimiento incompletos.</b> <b>Acción:</b> referenciar consulta de estado tras timeout y acordar región, ventana, método y fuente de métricas.'),P('Hallazgos por perspectiva','H1x'),P('Negocio','H2x'),P('Objetivo, actor, canal, alcance, elegibilidad y dependencias están claros. Queda confirmar cómo se selecciona el crédito cuando el cliente posee varios créditos activos y si esa selección pertenece a otra experiencia.'),P('Calidad','H2x'),P('La historia y los criterios son mayormente observables. La verificabilidad está condicionada por contratos no adjuntos; el escenario 07 requiere mapeo inequívoco; también se requiere precisar la política de desafío y el plan de medición.'),P('Técnica','H2x'),P('La separación frontend-BFF-servicios, fuentes autoritativas, idempotencia y errores están planteados. No se pueden validar contratos/versiones; tampoco manejo del token de desafío ni consulta del estado tras timeout.'),P('Preguntas abiertas','H1x')]
qrows=[[P('<b>Prioridad</b>','HeaderCell'),P('<b>Pregunta</b>','HeaderCell'),P('<b>Responsable sugerido</b>','HeaderCell')]]
qs=[('Alta','¿Cuáles son los contratos aprobados y versionados de BFF y servicios, con esquemas y respuestas?','PO / equipos API'),('Alta','¿Cuál es el mapeo condición → HTTP/código funcional → acción frontend para sesión inválida, falta de titularidad y desafío fallido?','PO / seguridad / QA'),('Alta','¿Qué mecanismo aprobado aplica al desafío y cómo se protege challengeToken en tránsito, procesamiento y logs?','Seguridad / equipo de pagos'),('Media','¿Qué operación consulta el estado tras timeout y qué región, ventana, herramienta y métricas aplican a la prueba de carga?','Arquitectura / SRE / QA'),('Baja','¿La selección de crédito entre varios activos está fuera de este alcance y dónde se resuelve?','PO Créditos Personas')]
for q in qs:qrows.append([P(q[0],'Cellx'),P(q[1],'Cellx'),P(q[2],'Cellx')])
qt=Table(qrows,colWidths=[2*cm,10.3*cm,4.7*cm],repeatRows=1)
qt.setStyle(TableStyle([('BACKGROUND',(0,0),(-1,0),HexColor('#17365D')),('TEXTCOLOR',(0,0),(-1,0),colors.white),('VALIGN',(0,0),(-1,-1),'TOP'),('GRID',(0,0),(-1,-1),.35,HexColor('#B7C9D6')),('ROWBACKGROUNDS',(0,1),(-1,-1),[colors.white,HexColor('#F3F6F9')]),('LEFTPADDING',(0,0),(-1,-1),5),('RIGHTPADDING',(0,0),(-1,-1),5),('TOPPADDING',(0,0),(-1,-1),4),('BOTTOMPADDING',(0,0),(-1,-1),4)]))
story += [qt,P('Fuentes y alcance de la revisión','H1x'),P('• HDU-007, versión 1.0; secciones 1–5.<br/>• base_conocimiento/01_plantilla_estandar_hdu.md, secciones de identificación, reglas y criterios.<br/>• base_conocimiento/02_definition_of_ready.md, lista de revisión y bloqueo.<br/>• base_conocimiento/03_arquitectura_catalogo_sistemas.md, vista conceptual y preguntas técnicas.<br/>• base_conocimiento/04_estandares_no_funcionales.md, rendimiento, seguridad, privacidad, observabilidad y resiliencia.<br/>• base_conocimiento/05_casos_calibrados.md, casos A–C.<br/><b>Limitaciones:</b> los contratos API y la política específica del desafío no se encuentran entre las referencias entregadas. Los estándares describen criterios generales, no contratos de esta operación.')]
class NumberedCanvas(pdfcanvas.Canvas):
 def __init__(self,*args,**kwargs): super().__init__(*args,**kwargs); self._saved_page_states=[]
 def showPage(self): self._saved_page_states.append(dict(self.__dict__)); self._startPage()
 def save(self):
  total=len(self._saved_page_states)
  for state in self._saved_page_states:
   self.__dict__.update(state); w,h=A4
   self.saveState(); self.setFont('Helvetica',8); self.setFillColor(HexColor('#44546A'))
   self.drawString(2*cm,h-1.25*cm,'HDU-007 | Evaluación')
   self.drawRightString(w-2*cm,1.25*cm,f'Página {self._pageNumber} de {total}')
   self.restoreState(); pdfcanvas.Canvas.showPage(self)
  pdfcanvas.Canvas.save(self)
doc=SimpleDocTemplate(str(out),pagesize=A4,rightMargin=2*cm,leftMargin=2*cm,topMargin=2*cm,bottomMargin=2*cm,title='Evaluación HDU-007')
doc.build(story,canvasmaker=NumberedCanvas)
print(out.resolve())
