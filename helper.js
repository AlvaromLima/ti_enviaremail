function getOffset(currentPage = 1, listPerPage) {
    return (currentPage-1) * [listPerPage];
}
  
function emptyOrRows(rows) {
    if (!rows) {
      return [];
    }
    return rows;
}

function monta_data_hora(numero){
    numeroCerto = numero;    
    if(numero < 10) {
        numeroCerto = "0" + numero;
    }
    return numeroCerto;
}

function formata_data_hora(dta, mais3horas){
    if (mais3horas){
        dta.setHours(dta.getHours() + 3);
    }
    var dataFormatada = dta.getFullYear().toString()+"-"
        +((dta.getMonth()+1).toString().length==2?(dta.getMonth()+1).toString():"0"+(dta.getMonth()+1).toString())+"-"
        +(dta.getDate().toString().length==2?dta.getDate().toString():"0"+dta.getDate().toString())+" "
        +(dta.getHours().toString().length==2?dta.getHours().toString():"0"+dta.getHours().toString())+":"
        +(dta.getMinutes().toString().length==2?dta.getMinutes().toString():"0"+dta.getMinutes().toString())+":"
        +(dta.getSeconds().toString().length==2?dta.getSeconds().toString():"0"+dta.getSeconds().toString());
    return dataFormatada;
}

function formata_hora(hora){
    hora.setHours(hora.getHours() + 3);
    var horaFormatada = ((hora.getHours()).toString().length==2?hora.getHours().toString():"0"+hora.getHours().toString())+":"
    +(hora.getMinutes().toString().length==2?hora.getMinutes().toString():"0"+hora.getMinutes().toString())+":"
    +(hora.getSeconds().toString().length==2?hora.getSeconds().toString():"0"+hora.getSeconds().toString());
    return horaFormatada;
}

module.exports = {
    getOffset,
    emptyOrRows,
    monta_data_hora,
    formata_data_hora,
    formata_hora
}
