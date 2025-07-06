document.addEventListener('DOMContentLoaded', function () {
    const rutInput = document.getElementById('rut');
    const numeroInput = document.getElementById('direccion_numero');
    const dvInput = document.getElementById('dv');
    const nombreInput = document.getElementById('nombre');
    const calleInput = document.getElementById('direccion_calle');
    const ciudadInput = document.getElementById('direccion_ciudad');
    const botonVerificar = document.getElementById('btnVerificar');
    const form = document.querySelector('form');

    
    rutInput.addEventListener('input', function () {
        this.value = this.value.replace(/[^0-9]/g, '');
    });

    dvInput.addEventListener('input', function () {
        let value = this.value.replace(/[^0-9kK]/g, '');
        this.value = value.toUpperCase();
    });

    numeroInput.addEventListener('input', function () {
        this.value = this.value.replace(/[^0-9]/g, '');
    });

    
    function validarRut(rutCompleto) {
        if (!/^[0-9]+[-|‐]{0,1}[0-9kK]{1}$/.test(rutCompleto)) {
            return false;
        }

        let rutNumeros = rutCompleto.replace(/[-|‐]/g, '').slice(0, -1);
        let dv = rutCompleto.replace(/[-|‐]/g, '').slice(-1).toUpperCase();

        let suma = 0;
        let multiplicador = 2;

        for (let i = rutNumeros.length - 1; i >= 0; i--) {
            suma += parseInt(rutNumeros[i]) * multiplicador;
            multiplicador = (multiplicador === 7) ? 2 : multiplicador + 1;
        }

        let resultado = 11 - (suma % 11);
        let dvCalculado = (resultado === 11) ? '0' : (resultado === 10) ? 'K' : resultado.toString();

        return dvCalculado === dv;
    }

    
    botonVerificar.addEventListener('click', function () {
        const rutCompleto = rutInput.value + '-' + dvInput.value;

        
        if (!validarRut(rutCompleto)) {
            alert('El RUT ingresado no es válido. Por favor, revíselo.');
            rutInput.focus();
            return;
        }

      
        nombreInput.value = nombreInput.value.toUpperCase();
        calleInput.value = calleInput.value.toUpperCase();
        ciudadInput.value = ciudadInput.value.toUpperCase();

      
        if (isNaN(numeroInput.value)) {
            alert("El número de dirección debe ser un valor numérico.");
            numeroInput.focus();
            return;
        }

        
        alert("✅ El formulario fue ingresado correctamente.");
    });
});
