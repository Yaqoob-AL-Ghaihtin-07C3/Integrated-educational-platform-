import mysql from 'mysql2/promise';

const connection = await mysql.createConnection(process.env.DATABASE_URL);

try {
  // إدراج المواد الدراسية
  const subjects = [
    { name: 'رياضيات', description: 'دروس الرياضيات الشاملة', icon: '📐' },
    { name: 'إنجليزي', description: 'دروس اللغة الإنجليزية', icon: '🌍' },
    { name: 'فيزياء', description: 'دروس الفيزياء التطبيقية', icon: '⚛️' },
    { name: 'كيمياء', description: 'دروس الكيمياء العملية', icon: '🧪' },
    { name: 'أحياء', description: 'دروس الأحياء والعلوم', icon: '🔬' },
    { name: 'عربي', description: 'دروس اللغة العربية', icon: '📖' },
  ];

  for (const subject of subjects) {
    await connection.execute(
      'INSERT INTO subjects (name, description, icon) VALUES (?, ?, ?)',
      [subject.name, subject.description, subject.icon]
    );
  }

  console.log('✓ تم إدراج المواد الدراسية');

  // إدراج الصفوف الدراسية
  const grades = [
    { name: 'الصف الأول الابتدائي', level: 1 },
    { name: 'الصف الثاني الابتدائي', level: 2 },
    { name: 'الصف الثالث الابتدائي', level: 3 },
    { name: 'الصف الرابع الابتدائي', level: 4 },
    { name: 'الصف الخامس الابتدائي', level: 5 },
    { name: 'الصف السادس الابتدائي', level: 6 },
  ];

  for (const grade of grades) {
    await connection.execute(
      'INSERT INTO grades (name, level) VALUES (?, ?)',
      [grade.name, grade.level]
    );
  }

  console.log('✓ تم إدراج الصفوف الدراسية');

  console.log('✓ تم إنشاء البيانات التجريبية بنجاح');
} catch (error) {
  console.error('خطأ في إنشاء البيانات:', error);
} finally {
  await connection.end();
}
