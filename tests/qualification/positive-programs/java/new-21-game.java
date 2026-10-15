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
int n=(int)num(d.get("n")),k=(int)num(d.get("k")),max=(int)num(d.get("maxPts"));if(k==0||n>=k+max-1)return Map.of("numerator","1","denominator","1");if(n<k)return Map.of("numerator","0","denominator","1");java.math.BigInteger denom=bi(max).pow(k),window=denom,answer=bi(0);java.math.BigInteger[] mass=new java.math.BigInteger[k+max];Arrays.fill(mass,bi(0));mass[0]=denom;for(int score=1;score<mass.length;score++){mass[score]=window.divide(bi(max));if(score<k)window=window.add(mass[score]);else if(score<=n)answer=answer.add(mass[score]);int expired=score-max;if(expired>=0&&expired<k)window=window.subtract(mass[expired]);}java.math.BigInteger gcd=answer.gcd(denom);return Map.of("numerator",answer.divide(gcd).toString(),"denominator",denom.divide(gcd).toString());
    }
}
