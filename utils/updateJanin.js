const ibuModel = require('../models/Ibu') 
const constants = require('../utils/constants');  // Mengimpor fungsi calculatePregnancyAge

const updateJanin = async () => {
  try {
    const ibuList = await ibuModel.getAllIbu();

    for (const ibu of ibuList) {
      const usiaBaru = constants.calculatePregnancyAge(ibu.tanggal_input_kandungan);
      
      if (
        ibu.usia_kandungan_minggu !== usiaBaru.minggu ||
        ibu.usia_kandungan_hari !== usiaBaru.hari
      ) {
        await ibuModel.updateUsiaKandungan(ibu.user_id, usiaBaru.minggu, usiaBaru.hari);
        console.log(`Update usia kandungan ibu_id ${ibu.user_id} ke minggu ${usiaBaru.minggu} hari ${usiaBaru.hari}`);
      }
    }
  } catch (error) {
    console.error('Error update usia kandungan:', error);
  }
};

module.exports = updateJanin;