import java.util.*;
public class Solution {
    @SuppressWarnings("unchecked") static Map<String,Object> obj(Object x) { return (Map<String,Object>)x; }
    @SuppressWarnings("unchecked") static List<Object> list(Object x) { return (List<Object>)x; }
    static long num(Object x) { return ((Number)x).longValue(); }
    static String str(Object x) { return (String)x; }
    static long[] arr(Object x) { List<Object> a=list(x); long[] r=new long[a.size()]; for(int i=0;i<r.length;i++)r[i]=num(a.get(i)); return r; }
    static List<Object> boxed(long[] a) { List<Object> r=new ArrayList<>(); for(long x:a)r.add(x);return r; }
    public static Object solve(Object data) {
        Map<String,Object> d=obj(data);
String s=str(d.get("digits"));class DFS{boolean go(int start,java.math.BigInteger prev){if(start==s.length())return true;if(prev.signum()==0)return false;java.math.BigInteger want=prev.subtract(java.math.BigInteger.ONE),v=java.math.BigInteger.ZERO;for(int j=start;j<s.length();j++){v=v.multiply(java.math.BigInteger.TEN).add(java.math.BigInteger.valueOf(s.charAt(j)-'0'));int cmp=v.compareTo(want);if(cmp>0)break;if(cmp==0&&go(j+1,v))return true;}return false;}}DFS f=new DFS();for(int cut=1;cut<s.length();cut++)if(f.go(cut,new java.math.BigInteger(s.substring(0,cut))))return true;return false;
    }
}
