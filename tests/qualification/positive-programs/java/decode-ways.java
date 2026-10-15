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
String s=str(d.get("digits"));java.math.BigInteger two=bi(1),one=bi(s.charAt(0)=='0'?0:1);for(int i=1;i<s.length();i++){java.math.BigInteger next=s.charAt(i)=='0'?bi(0):one;int pair=Integer.parseInt(s.substring(i-1,i+1));if(pair>=10&&pair<=26)next=next.add(two);two=one;one=next;}return one.toString();
    }
}
