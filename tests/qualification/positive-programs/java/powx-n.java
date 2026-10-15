import java.util.*;
public class Solution {
    @SuppressWarnings("unchecked") static Map<String,Object> obj(Object x) { return (Map<String,Object>)x; }
    @SuppressWarnings("unchecked") static List<Object> list(Object x) { return (List<Object>)x; }
    static long num(Object x) { return ((Number)x).longValue(); }
    static String str(Object x) { return (String)x; }
    static long[] arr(Object x) { List<Object> a=list(x); long[] r=new long[a.size()]; for(int i=0;i<r.length;i++)r[i]=num(a.get(i)); return r; }
    static List<Object> boxed(long[] a) { List<Object> r=new ArrayList<>(); for(long x:a)r.add(x);return r; }
static java.math.BigInteger bi(long x){return java.math.BigInteger.valueOf(x);}
    public static Object solve(Object data) {
        Map<String,Object> d=obj(data);
java.math.BigInteger n=bi(num(d.get("numerator"))),den=bi(num(d.get("denominator"))),g=n.gcd(den);int exp=(int)num(d.get("exponent"));n=n.divide(g).pow(Math.abs(exp));den=den.divide(g).pow(Math.abs(exp));if(exp<0){java.math.BigInteger t=n;n=den;den=t;}if(den.signum()<0){n=n.negate();den=den.negate();}g=n.gcd(den);return Map.of("numerator",n.divide(g).toString(),"denominator",den.divide(g).toString());
    }
}
